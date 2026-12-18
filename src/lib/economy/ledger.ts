/**
 * Economy Ledger (SPEC-001 §6, S-2.3)
 * Idempotent ledger with DB transactions, daily/session caps, row-level locking
 */

import type { QueryClient } from '../db/query-client';

export interface EconomyBalance {
  points: number;
  coins: number;
}

export interface AwardCoinsInput {
  familyId: string;
  childId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
  now: Date;
  isCorrect?: boolean;
  isBelowGrade?: boolean;
}

export interface AwardPointsInput {
  familyId: string;
  childId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
  now: Date;
}

export interface SpendCoinsInput {
  familyId: string;
  childId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
  now: Date;
}

export interface EconomyLedger {
  getBalance(familyId: string, childId: string): Promise<EconomyBalance>;
  awardCoins(input: AwardCoinsInput): Promise<number>;
  awardPoints(input: AwardPointsInput): Promise<number>;
  spendCoins(input: SpendCoinsInput): Promise<number>;
}

// Constants for caps
const DAILY_COIN_CAP = 100;
const SESSION_COIN_CAP = 50;
const SESSION_GAP_MS = 30 * 60 * 1000; // 30 minutes

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameSession(lastActivity: Date | null, now: Date): boolean {
  if (!lastActivity) return false;
  return now.getTime() - toDate(lastActivity).getTime() < SESSION_GAP_MS;
}

// Find the session start (first award after last gap)
async function findSessionStart(tx: QueryClient, familyId: string, childId: string, now: Date): Promise<Date | null> {
  // Get all positive coin awards for this child, ordered by time
  const result = await tx.query<{ created_at: Date | string }>(
    `select created_at from economy_ledger
     where family_id = $1 and child_id = $2 and currency = 'coins' and amount > 0
     order by created_at asc`,
    [familyId, childId]
  );

  if (result.rows.length === 0) return null;

  // Find the first award after the last gap
  let sessionStart = toDate(result.rows[0].created_at);
  for (let i = 1; i < result.rows.length; i++) {
    const current = toDate(result.rows[i].created_at);
    const previous = toDate(result.rows[i - 1].created_at);
    if (current.getTime() - previous.getTime() >= SESSION_GAP_MS) {
      sessionStart = current;
    }
  }

  // If the latest award is in a different session from now, return null (new session)
  const lastActivity = toDate(result.rows[result.rows.length - 1].created_at);
  if (!isSameSession(lastActivity, now)) {
    return null;
  }

  return sessionStart;
}

export function createEconomyLedger(db: QueryClient): EconomyLedger {
  return {
    async getBalance(familyId: string, childId: string): Promise<EconomyBalance> {
      const [pointsResult, coinsResult] = await Promise.all([
        db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'points'
           order by created_at desc limit 1`,
          [familyId, childId]
        ),
        db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1`,
          [familyId, childId]
        ),
      ]);

      const points = pointsResult.rows[0] ? parseInt(pointsResult.rows[0].balance_after, 10) : 0;
      const coins = coinsResult.rows[0] ? parseInt(coinsResult.rows[0].balance_after, 10) : 0;

      return { points, coins };
    },

    async awardCoins(input: AwardCoinsInput): Promise<number> {
      const { familyId, childId, amount, reason, idempotencyKey, now, isCorrect, isBelowGrade } = input;

      // Zero coins for failures or below-grade tasks - don't insert ledger entry (amount <> 0 constraint)
      const effectiveAmount = (isCorrect === false || isBelowGrade === true) ? 0 : amount;
      if (effectiveAmount <= 0) {
        const current = await this.getBalance(familyId, childId);
        // Still check idempotency for zero-amount attempts
        const existingResult = await db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and idempotency_key = $3 and currency = 'coins'`,
          [familyId, childId, idempotencyKey]
        );
        if (existingResult.rows.length > 0) {
          return parseInt(existingResult.rows[0].balance_after, 10);
        }
        return current.coins;
      }

      // Use transaction with row-level locking for atomicity
      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      return await db.transaction(async (tx) => {
        // Lock the child's ledger rows for update to serialize concurrent mutations
        await tx.query(
          `select 1 from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1
           for update`,
          [familyId, childId]
        );

        // Get current balance
        const currentResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1`,
          [familyId, childId]
        );
        const currentCoins = currentResult.rows[0] ? parseInt(currentResult.rows[0].balance_after, 10) : 0;

        // Check idempotency - if already exists, return current balance
        const existingResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and idempotency_key = $3 and currency = 'coins'`,
          [familyId, childId, idempotencyKey]
        );
        if (existingResult.rows.length > 0) {
          return parseInt(existingResult.rows[0].balance_after, 10);
        }

        // Calculate daily earned today (only positive amounts, before this transaction)
        const dayStart = startOfDay(now);
        const dailyResult = await tx.query<{ total: string }>(
          `select coalesce(sum(amount), 0) as total from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           and amount > 0 and created_at >= $3`,
          [familyId, childId, dayStart]
        );
        const dailyEarned = parseInt(dailyResult.rows[0]?.total ?? '0', 10);

        // Calculate session earned (since session start, only positive amounts, before this transaction)
        const sessionStart = await findSessionStart(tx, familyId, childId, now);
        let sessionEarned = 0;
        if (sessionStart) {
          const sessionResult = await tx.query<{ total: string }>(
            `select coalesce(sum(amount), 0) as total from economy_ledger
             where family_id = $1 and child_id = $2 and currency = 'coins'
             and amount > 0 and created_at >= $3`,
            [familyId, childId, sessionStart]
          );
          sessionEarned = parseInt(sessionResult.rows[0]?.total ?? '0', 10);
        }

        // Apply caps
        const remainingDaily = Math.max(0, DAILY_COIN_CAP - dailyEarned);
        const remainingSession = Math.max(0, SESSION_COIN_CAP - sessionEarned);
        const allowedAmount = Math.min(effectiveAmount, remainingDaily, remainingSession);

        const newBalance = currentCoins + allowedAmount;

        // Insert ledger entry (only if allowedAmount > 0)
        if (allowedAmount > 0) {
          await tx.query(
            `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason, created_at)
             values ($1, $2, $3, 'coins', $4, $5, $6, $7)
             on conflict (family_id, child_id, idempotency_key) do nothing`,
            [familyId, childId, idempotencyKey, allowedAmount, newBalance, reason, now]
          );
        }

        return newBalance;
      });
    },

    async awardPoints(input: AwardPointsInput): Promise<number> {
      const { familyId, childId, amount, reason, idempotencyKey, now } = input;

      if (amount <= 0) {
        const current = await this.getBalance(familyId, childId);
        // Check idempotency for zero-amount attempts
        const existingResult = await db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and idempotency_key = $3 and currency = 'points'`,
          [familyId, childId, idempotencyKey]
        );
        if (existingResult.rows.length > 0) {
          return parseInt(existingResult.rows[0].balance_after, 10);
        }
        return current.points;
      }

      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      return await db.transaction(async (tx) => {
        // Lock for update
        await tx.query(
          `select 1 from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'points'
           order by created_at desc limit 1
           for update`,
          [familyId, childId]
        );

        // Get current balance
        const currentResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'points'
           order by created_at desc limit 1`,
          [familyId, childId]
        );
        const currentPoints = currentResult.rows[0] ? parseInt(currentResult.rows[0].balance_after, 10) : 0;

        // Check idempotency
        const existingResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and idempotency_key = $3 and currency = 'points'`,
          [familyId, childId, idempotencyKey]
        );
        if (existingResult.rows.length > 0) {
          return parseInt(existingResult.rows[0].balance_after, 10);
        }

        const newBalance = currentPoints + amount;

        await tx.query(
          `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason, created_at)
           values ($1, $2, $3, 'points', $4, $5, $6, $7)
           on conflict (family_id, child_id, idempotency_key) do nothing`,
          [familyId, childId, idempotencyKey, amount, newBalance, reason, now]
        );

        return newBalance;
      });
    },

    async spendCoins(input: SpendCoinsInput): Promise<number> {
      const { familyId, childId, amount, reason, idempotencyKey, now } = input;

      if (amount <= 0) {
        throw new Error('Spend amount must be positive');
      }

      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      if (!db.transaction) {
        throw new Error("Database transaction not supported");
      }
      return await db.transaction(async (tx) => {
        // Lock for update
        await tx.query(
          `select 1 from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1
           for update`,
          [familyId, childId]
        );

        // Get current balance
        const currentResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1`,
          [familyId, childId]
        );
        const currentCoins = currentResult.rows[0] ? parseInt(currentResult.rows[0].balance_after, 10) : 0;

        // Check idempotency
        const existingResult = await tx.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and idempotency_key = $3 and currency = 'coins'`,
          [familyId, childId, idempotencyKey]
        );
        if (existingResult.rows.length > 0) {
          return parseInt(existingResult.rows[0].balance_after, 10);
        }

        // Check sufficient balance
        if (currentCoins < amount) {
          throw new Error('Insufficient coins');
        }

        const newBalance = currentCoins - amount;

        await tx.query(
          `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason, created_at)
           values ($1, $2, $3, 'coins', $4, $5, $6, $7)
           on conflict (family_id, child_id, idempotency_key) do nothing`,
          [familyId, childId, idempotencyKey, -amount, newBalance, reason, now]
        );

        return newBalance;
      });
    },
  };
}
