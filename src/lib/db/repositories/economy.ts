/**
 * Economy Repository (SPEC-001 §6)
 */

import type { QueryClient } from '../query-client';

export interface EconomyBalance {
  points: number;
  coins: number;
}

export interface EconomyRepository {
  getBalance(familyId: string, childId: string): Promise<EconomyBalance>;
  addPoints(familyId: string, childId: string, amount: number, reason: string, idempotencyKey: string, now: Date): Promise<number>;
  addCoins(familyId: string, childId: string, amount: number, reason: string, idempotencyKey: string, now: Date): Promise<number>;
}

export function createEconomyRepository(db: QueryClient): EconomyRepository {
  return {
    async getBalance(familyId, childId) {
      const [pointsResult, coinsResult] = await Promise.all([
        db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'points'
           order by created_at desc limit 1`,
          [familyId, childId],
        ),
        db.query<{ balance_after: string }>(
          `select balance_after from economy_ledger
           where family_id = $1 and child_id = $2 and currency = 'coins'
           order by created_at desc limit 1`,
          [familyId, childId],
        ),
      ]);

      const points = pointsResult.rows[0] ? parseInt(pointsResult.rows[0].balance_after, 10) : 0;
      const coins = coinsResult.rows[0] ? parseInt(coinsResult.rows[0].balance_after, 10) : 0;

      return { points, coins };
    },

    async addPoints(familyId, childId, amount, reason, idempotencyKey, now) {
      const current = await this.getBalance(familyId, childId);
      const newBalance = current.points + amount;

      await db.query(
        `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason, created_at)
         values ($1, $2, $3, 'points', $4, $5, $6, $7)
         on conflict (family_id, child_id, idempotency_key) do nothing`,
        [familyId, childId, idempotencyKey, amount, newBalance, reason, now],
      );

      return newBalance;
    },

    async addCoins(familyId, childId, amount, reason, idempotencyKey, now) {
      const current = await this.getBalance(familyId, childId);
      const newBalance = current.coins + amount;

      await db.query(
        `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason, created_at)
         values ($1, $2, $3, 'coins', $4, $5, $6, $7)
         on conflict (family_id, child_id, idempotency_key) do nothing`,
        [familyId, childId, idempotencyKey, amount, newBalance, reason, now],
      );

      return newBalance;
    },
  };
}
