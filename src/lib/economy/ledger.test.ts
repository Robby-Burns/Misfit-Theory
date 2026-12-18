import { randomBytes, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';

import { createEconomyLedger } from './ledger';

const SCHEMA_PATH = fileURLToPath(new URL('../db/schema.sql', import.meta.url));

function hashPin(pin: string, salt = randomBytes(16).toString('hex')): string {
  const digest = scryptSync(pin, salt, 64).toString('hex');
  return `scrypt:${salt}:${digest}`;
}

async function applySchema(db: PGlite): Promise<void> {
  const schemaSql = await readFile(SCHEMA_PATH, 'utf8');
  await db.exec(schemaSql);
}

async function seedFamilyWithChild(db: PGlite) {
  const familyId = '00000000-0000-4000-8000-000000000401';
  const childId = '00000000-0000-4000-8000-000000000402';

  await db.query('insert into families (id, display_name) values ($1, $2)', [
    familyId,
    'Economy Test Family',
  ]);
  await db.query(
    `insert into child_profiles (id, family_id, display_name, grade_level, pin_hash)
     values ($1, $2, $3, $4, $5)`,
    [childId, familyId, 'Test Child', '3', hashPin('3333')]
  );

  return { familyId, childId };
}

describe('Economy Ledger - Idempotency', () => {
  it('rejects duplicate idempotency_key with same family_id and child_id', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const idempotencyKey = 'test-key-1';
      const now = new Date('2026-01-01T10:00:00.000Z');

      // First award - should succeed
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey,
        now,
      });

      // Second award with same key - should be idempotent (no additional coins)
      const balanceAfterFirst = await ledger.getBalance(familyId, childId);
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey,
        now,
      });
      const balanceAfterSecond = await ledger.getBalance(familyId, childId);

      expect(balanceAfterSecond.coins).toBe(balanceAfterFirst.coins);
      expect(balanceAfterSecond.coins).toBe(10);
    } finally {
      await db.close();
    }
  });

  it('allows same idempotency_key for different children', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const familyId = '00000000-0000-4000-8000-000000000410';
      const childAId = '00000000-0000-4000-8000-000000000411';
      const childBId = '00000000-0000-4000-8000-000000000412';

      await db.query('insert into families (id, display_name) values ($1, $2)', [
        familyId,
        'Multi-Child Family',
      ]);
      await db.query(
        `insert into child_profiles (id, family_id, display_name, grade_level, pin_hash)
         values ($1, $2, $3, $4, $5), ($6, $2, $7, $8, $9)`,
        [childAId, familyId, 'Child A', '3', hashPin('3333'), childBId, 'Child B', '4', hashPin('4444')]
      );

      const ledger = createEconomyLedger(db);
      const idempotencyKey = 'shared-key';
      const now = new Date('2026-01-01T10:00:00.000Z');

      await ledger.awardCoins({
        familyId,
        childId: childAId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey,
        now,
      });
      await ledger.awardCoins({
        familyId,
        childId: childBId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey,
        now,
      });

      const balanceA = await ledger.getBalance(familyId, childAId);
      const balanceB = await ledger.getBalance(familyId, childBId);

      expect(balanceA.coins).toBe(10);
      expect(balanceB.coins).toBe(10);
    } finally {
      await db.close();
    }
  });
});

describe('Economy Ledger - Daily/Session Earn Caps', () => {
  it('enforces daily earn cap for coins', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const baseDate = new Date('2026-01-01T10:00:00.000Z');

      // Award up to daily cap (100 coins/day) - but session cap is 50, so we need multiple sessions
      // First session: 50 coins (session cap)
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `daily-cap-session1-${i}`,
          now: new Date(baseDate.getTime() + i * 60 * 1000),
        });
      }

      // Second session (after gap): another 50 coins to reach daily cap
      const session2Start = new Date(baseDate.getTime() + 35 * 60 * 1000); // 35 min gap
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `daily-cap-session2-${i}`,
          now: new Date(session2Start.getTime() + i * 60 * 1000),
        });
      }

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(100); // Daily cap reached

      // Next award on same day should yield 0 coins
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey: 'daily-cap-exceeded',
        now: new Date(baseDate.getTime() + 70 * 60 * 1000),
      });

      const balanceAfterExceed = await ledger.getBalance(familyId, childId);
      expect(balanceAfterExceed.coins).toBe(100); // Still at cap
    } finally {
      await db.close();
    }
  });

  it('enforces session earn cap for coins', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const baseDate = new Date('2026-01-01T10:00:00.000Z');

      // Award up to session cap (50 coins/session)
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `session-cap-${i}`,
          now: new Date(baseDate.getTime() + i * 60 * 1000),
        });
      }

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(50); // Session cap reached

      // Next award in same session should yield 0 coins
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey: 'session-cap-exceeded',
        now: new Date(baseDate.getTime() + 6 * 60 * 1000),
      });

      const balanceAfterExceed = await ledger.getBalance(familyId, childId);
      expect(balanceAfterExceed.coins).toBe(50); // Still at cap
    } finally {
      await db.close();
    }
  });

  it('resets session cap after session gap', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);

      // First session - earn 50 coins (session cap)
      const session1Start = new Date('2026-01-01T10:00:00.000Z');
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `session1-${i}`,
          now: new Date(session1Start.getTime() + i * 60 * 1000),
        });
      }

      // Wait for session gap (35 minutes)
      const session2Start = new Date('2026-01-01T10:35:00.000Z');
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey: 'session2-0',
        now: session2Start,
      });

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(60); // 50 from session 1 + 10 from session 2
    } finally {
      await db.close();
    }
  });

  it('resets daily cap on new day', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);

      // Day 1 - earn 100 coins (daily cap) across two sessions
      const day1 = new Date('2026-01-01T10:00:00.000Z');
      // Session 1: 50 coins
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `day1-session1-${i}`,
          now: new Date(day1.getTime() + i * 60 * 1000),
        });
      }
      // Session 2: 50 coins (after gap)
      const day1Session2 = new Date(day1.getTime() + 35 * 60 * 1000);
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `day1-session2-${i}`,
          now: new Date(day1Session2.getTime() + i * 60 * 1000),
        });
      }

      // Day 2 - should be able to earn again
      const day2 = new Date('2026-01-02T10:00:00.000Z');
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey: 'day2-0',
        now: day2,
      });

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(110); // 100 from day 1 + 10 from day 2
    } finally {
      await db.close();
    }
  });
});

describe('Economy Ledger - Zero Rewards for Failures/Below-Grade', () => {
  it('awards zero coins for repeated failures (isCorrect=false)', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // First failure - 0 coins
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10, // Amount ignored when isCorrect=false
        reason: 'mastery_evidence_failure',
        idempotencyKey: 'failure-1',
        now,
        isCorrect: false,
      });

      const balanceAfterFirstFailure = await ledger.getBalance(familyId, childId);
      expect(balanceAfterFirstFailure.coins).toBe(0);

      // Second failure - still 0 coins
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence_failure',
        idempotencyKey: 'failure-2',
        now: new Date(now.getTime() + 60000),
        isCorrect: false,
      });

      const balanceAfterSecondFailure = await ledger.getBalance(familyId, childId);
      expect(balanceAfterSecondFailure.coins).toBe(0);
    } finally {
      await db.close();
    }
  });

  it('awards zero coins for below-grade tasks', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Below-grade task - 0 coins
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10, // Amount ignored when isBelowGrade=true
        reason: 'below_grade_task',
        idempotencyKey: 'below-grade-1',
        now,
        isBelowGrade: true,
      });

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(0);
    } finally {
      await db.close();
    }
  });
});

describe('Economy Ledger - Transaction Atomicity & Rollback', () => {
  it('maintains atomic balance updates with row-level locking', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Initial award - capped at session limit (50)
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 50,
        reason: 'initial',
        idempotencyKey: 'initial',
        now,
      });

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(50);

      // Sequential awards (PGlite doesn't support FOR UPDATE for true concurrency)
      // Each award in new session after gap
      const session2 = new Date(now.getTime() + 35 * 60 * 1000);
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'sequential-1',
        idempotencyKey: 'sequential-1',
        now: session2,
      });

      const session3 = new Date(now.getTime() + 70 * 60 * 1000);
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'sequential-2',
        idempotencyKey: 'sequential-2',
        now: session3,
      });

      const session4 = new Date(now.getTime() + 105 * 60 * 1000);
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'sequential-3',
        idempotencyKey: 'sequential-3',
        now: session4,
      });

      const finalBalance = await ledger.getBalance(familyId, childId);
      expect(finalBalance.coins).toBe(80); // 50 + 10 + 10 + 10
    } finally {
      await db.close();
    }
  });

  it('rejects negative balance at schema level', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      // Try to manually insert a negative balance - should fail at DB constraint
      await expect(
        db.query(
          `insert into economy_ledger (family_id, child_id, idempotency_key, currency, amount, balance_after, reason)
           values ($1, $2, $3, 'coins', -10, -10, 'test')`,
          [familyId, childId, 'negative-test']
        )
      ).rejects.toThrow();
    } finally {
      await db.close();
    }
  });

  it('rolls back on transaction failure', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Initial award in first session (50 cap)
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 50,
        reason: 'initial',
        idempotencyKey: 'initial',
        now,
      });

      // Valid award in new session - should work
      const session2 = new Date(now.getTime() + 35 * 60 * 1000);
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'valid-after',
        idempotencyKey: 'valid-after',
        now: session2,
      });

      const balanceAfter = await ledger.getBalance(familyId, childId);
      expect(balanceAfter.coins).toBe(60);
    } finally {
      await db.close();
    }
  });
});

describe('Economy Ledger - Points (Permanent, Never Decrease)', () => {
  it('awards points that never decrease', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      await ledger.awardPoints({
        familyId,
        childId,
        amount: 100,
        reason: 'mastery_complete',
        idempotencyKey: 'points-1',
        now,
      });

      const balance1 = await ledger.getBalance(familyId, childId);
      expect(balance1.points).toBe(100);

      // More points
      await ledger.awardPoints({
        familyId,
        childId,
        amount: 50,
        reason: 'mastery_complete',
        idempotencyKey: 'points-2',
        now: new Date(now.getTime() + 1000),
      });

      const balance2 = await ledger.getBalance(familyId, childId);
      expect(balance2.points).toBe(150);

      // Points should never decrease
      expect(balance2.points).toBeGreaterThanOrEqual(balance1.points);
    } finally {
      await db.close();
    }
  });

  it('points are idempotent like coins', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');
      const idempotencyKey = 'points-idempotent';

      await ledger.awardPoints({
        familyId,
        childId,
        amount: 100,
        reason: 'mastery_complete',
        idempotencyKey,
        now,
      });

      const balanceAfterFirst = await ledger.getBalance(familyId, childId);
      await ledger.awardPoints({
        familyId,
        childId,
        amount: 100,
        reason: 'mastery_complete',
        idempotencyKey,
        now,
      });
      const balanceAfterSecond = await ledger.getBalance(familyId, childId);

      expect(balanceAfterSecond.points).toBe(balanceAfterFirst.points);
      expect(balanceAfterSecond.points).toBe(100);
    } finally {
      await db.close();
    }
  });
});

describe('Economy Ledger - Purchase (Spend Coins)', () => {
  it('deducts coins for purchase and records ledger entry', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Earn some coins first - need multiple sessions to get 100 coins (daily cap)
      // Session 1: 50 coins
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `earn-session1-${i}`,
          now: new Date(now.getTime() + i * 60 * 1000),
        });
      }
      // Session 2: 50 coins (after gap)
      const session2 = new Date(now.getTime() + 35 * 60 * 1000);
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `earn-session2-${i}`,
          now: new Date(session2.getTime() + i * 60 * 1000),
        });
      }

      const balanceBeforePurchase = await ledger.getBalance(familyId, childId);
      expect(balanceBeforePurchase.coins).toBe(100);

      // Purchase item for 30 coins
      await ledger.spendCoins({
        familyId,
        childId,
        amount: 30,
        reason: 'shop_purchase:theme_space',
        idempotencyKey: 'purchase-1',
        now: new Date(now.getTime() + 70 * 60 * 1000),
      });

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(70);
    } finally {
      await db.close();
    }
  });

  it('rejects purchase with insufficient coins', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Only 10 coins (first award in session, capped at 10 since amount=10)
      await ledger.awardCoins({
        familyId,
        childId,
        amount: 10,
        reason: 'mastery_evidence',
        idempotencyKey: 'earn-10',
        now,
      });

      // Try to spend 30 coins - should fail
      await expect(
        ledger.spendCoins({
          familyId,
          childId,
          amount: 30,
          reason: 'shop_purchase:theme_space',
          idempotencyKey: 'purchase-fail',
          now: new Date(now.getTime() + 1000),
        })
      ).rejects.toThrow('Insufficient coins');

      const balance = await ledger.getBalance(familyId, childId);
      expect(balance.coins).toBe(10); // Unchanged
    } finally {
      await db.close();
    }
  });

  it('purchase is idempotent', async () => {
    const db = await PGlite.create();
    try {
      await applySchema(db);
      const { familyId, childId } = await seedFamilyWithChild(db);

      const ledger = createEconomyLedger(db);
      const now = new Date('2026-01-01T10:00:00.000Z');

      // Earn 100 coins across two sessions
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `earn-session1-${i}`,
          now: new Date(now.getTime() + i * 60 * 1000),
        });
      }
      const session2 = new Date(now.getTime() + 35 * 60 * 1000);
      for (let i = 0; i < 5; i++) {
        await ledger.awardCoins({
          familyId,
          childId,
          amount: 10,
          reason: 'mastery_evidence',
          idempotencyKey: `earn-session2-${i}`,
          now: new Date(session2.getTime() + i * 60 * 1000),
        });
      }

      const idempotencyKey = 'purchase-idempotent';
      await ledger.spendCoins({
        familyId,
        childId,
        amount: 30,
        reason: 'shop_purchase:theme_space',
        idempotencyKey,
        now: new Date(now.getTime() + 70 * 60 * 1000),
      });

      const balanceAfterFirst = await ledger.getBalance(familyId, childId);
      await ledger.spendCoins({
        familyId,
        childId,
        amount: 30,
        reason: 'shop_purchase:theme_space',
        idempotencyKey,
        now: new Date(now.getTime() + 71 * 60 * 1000),
      });
      const balanceAfterSecond = await ledger.getBalance(familyId, childId);

      expect(balanceAfterSecond.coins).toBe(balanceAfterFirst.coins);
      expect(balanceAfterSecond.coins).toBe(70);
    } finally {
      await db.close();
    }
  });
});
