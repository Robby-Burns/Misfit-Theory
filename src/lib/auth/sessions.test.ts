import { randomBytes, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';

import { createSessionRepository } from '../db/repositories/sessions';
import { createSessionService } from './sessions';

const SCHEMA_PATH = fileURLToPath(new URL('../db/schema.sql', import.meta.url));

function hashPin(pin: string, salt = randomBytes(16).toString('hex')): string {
  const digest = scryptSync(pin, salt, 64).toString('hex');
  return `scrypt:${salt}:${digest}`;
}

async function applySchema(db: PGlite): Promise<void> {
  const schemaSql = await readFile(SCHEMA_PATH, 'utf8');
  await db.exec(schemaSql);
}

async function seedFamilyAndChildren(db: PGlite) {
  const familyId = '00000000-0000-4000-8000-000000000201';
  const childAId = '00000000-0000-4000-8000-000000000202';
  const childBId = '00000000-0000-4000-8000-000000000203';

  await db.query('insert into families (id, display_name) values ($1, $2)', [
    familyId,
    'Session Rotation Family',
  ]);
  await db.query(
    `insert into child_profiles (id, family_id, display_name, grade_level, pin_hash)
     values ($1, $2, $3, $4, $5), ($6, $2, $7, $8, $9)`,
    [childAId, familyId, 'Child A', '1', hashPin('1111'), childBId, 'Child B', '2', hashPin('2222')]
  );

  return { familyId, childAId, childBId };
}

describe('AC-1.1.2 child session switching', () => {
  it('rotates the server session token, invalidates the previous child token, and binds the replacement to the selected child in the same family', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, childBId } = await seedFamilyAndChildren(db);
      const issuedTokens = ['token-child-a', 'token-child-b'];
      const tokenFactory = () => {
        const token = issuedTokens.shift();
        if (!token) {
          throw new Error('test token factory exhausted');
        }
        return token;
      };

      const repository = createSessionRepository(db);
      const sessionService = createSessionService(repository, { tokenFactory });

      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '1111',
        now: new Date('2026-11-30T12:00:00.000Z'),
      });

      expect(created.token).toBe('token-child-a');

      const switched = await sessionService.switchChildSession({
        currentToken: created.token,
        targetChildId: childBId,
        targetChildPin: '2222',
        now: new Date('2026-11-30T12:05:00.000Z'),
      });

      expect(switched.token).toBe('token-child-b');
      expect(switched.token).not.toBe(created.token);

      const oldResolution = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T12:05:01.000Z'),
      });
      expect(oldResolution).toBeNull();

      const newResolution = await sessionService.resolveSession({
        token: switched.token,
        now: new Date('2026-11-30T12:05:01.000Z'),
      });

      expect(newResolution).not.toBeNull();
      expect(newResolution?.familyId).toBe(familyId);
      expect(newResolution?.childId).toBe(childBId);
      expect(newResolution?.actorRole).toBe('Child_Learner');

      const rows = await db.query<{
        actor_role: string;
        child_id: string;
        family_id: string;
        revoked_at: string | null;
        rotated_from: string | null;
        token_hash: string;
      }>(
        `select family_id, child_id, actor_role, revoked_at, rotated_from, token_hash
         from sessions
         order by created_at asc, id asc`
      );

      expect(rows.rows).toHaveLength(2);
      const [oldRow, newRow] = rows.rows;
      expect(oldRow.family_id).toBe(familyId);
      expect(oldRow.child_id).toBe(childAId);
      expect(oldRow.actor_role).toBe('Child_Learner');
      expect(oldRow.revoked_at).not.toBeNull();
      expect(oldRow.token_hash).not.toBe(newRow.token_hash);
      expect(oldRow.token_hash).not.toBe(created.token);

      expect(newRow.family_id).toBe(familyId);
      expect(newRow.child_id).toBe(childBId);
      expect(newRow.actor_role).toBe('Child_Learner');
      expect(newRow.revoked_at).toBeNull();
      expect(newRow.rotated_from).not.toBeNull();
      expect(newRow.token_hash).not.toBe(switched.token);
    } finally {
      await db.close();
    }
  });

  it('rejects switch when target PIN changes before atomic rotation and leaves the current session active', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, childBId } = await seedFamilyAndChildren(db);
      const issuedTokens = ['token-child-a', 'token-child-b'];
      const tokenFactory = () => {
        const token = issuedTokens.shift();
        if (!token) {
          throw new Error('test token factory exhausted');
        }
        return token;
      };

      const repository = createSessionRepository(db);
      const wrappedRepository = {
        ...repository,
        rotateChildSession: async (input: Parameters<typeof repository.rotateChildSession>[0]) => {
          await db.query('update child_profiles set pin_hash = $2 where id = $1', [
            childBId,
            hashPin('9999'),
          ]);
          return repository.rotateChildSession(input);
        },
      };
      const sessionService = createSessionService(wrappedRepository, {
        tokenFactory,
      });

      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '1111',
        now: new Date('2026-11-30T12:00:00.000Z'),
      });

      await expect(
        sessionService.switchChildSession({
          currentToken: created.token,
          targetChildId: childBId,
          targetChildPin: '2222',
          now: new Date('2026-11-30T12:05:00.000Z'),
        })
      ).rejects.toThrow();

      const oldResolution = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T12:05:01.000Z'),
      });
      expect(oldResolution).not.toBeNull();
      expect(oldResolution?.familyId).toBe(familyId);
      expect(oldResolution?.childId).toBe(childAId);
      expect(oldResolution?.actorRole).toBe('Child_Learner');

      const rows = await db.query<{ revoked_at: string | null }>(
        'select revoked_at from sessions order by created_at asc, id asc'
      );
      expect(rows.rows).toHaveLength(1);
      expect(rows.rows[0]?.revoked_at).toBeNull();
    } finally {
      await db.close();
    }
  });

  it('rejects child session creation when PIN changes before atomic insert and leaves no session row', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId } = await seedFamilyAndChildren(db);
      const repository = createSessionRepository(db);
      const wrappedRepository = {
        ...repository,
        createSession: async (input: Parameters<typeof repository.createSession>[0]) => {
          await db.query('update child_profiles set pin_hash = $2 where id = $1', [
            childAId,
            hashPin('9999'),
          ]);
          return repository.createSession(input);
        },
      };
      const sessionService = createSessionService(wrappedRepository, {
        tokenFactory: () => 'token-child-a',
      });

      await expect(
        sessionService.createChildSession({
          familyId,
          childId: childAId,
          childPin: '1111',
          now: new Date('2026-11-30T12:00:00.000Z'),
        })
      ).rejects.toThrow();

      const rows = await db.query<{ id: string }>('select id from sessions');
      expect(rows.rows).toHaveLength(0);
    } finally {
      await db.close();
    }
  });

  it('rejects sessions that pair a family with a child from another family', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId } = await seedFamilyAndChildren(db);
      const otherFamilyId = '00000000-0000-4000-8000-000000000211';
      const otherChildId = '00000000-0000-4000-8000-000000000212';

      await db.query('insert into families (id, display_name) values ($1, $2)', [
        otherFamilyId,
        'Other Family',
      ]);
      await db.query(
        `insert into child_profiles (id, family_id, display_name, grade_level, pin_hash)
         values ($1, $2, $3, $4, $5)`,
        [otherChildId, otherFamilyId, 'Other Child', '2', hashPin('5555')]
      );

      await expect(
        db.query(
          `insert into sessions (
            family_id, child_id, actor_role, token_hash, expires_at
          ) values ($1, $2, 'Child_Learner', $3, $4)`,
          [familyId, otherChildId, 'token-hash-mismatch', new Date('2026-11-30T13:00:00.000Z')]
        )
      ).rejects.toMatchObject({ code: '23503' });
    } finally {
      await db.close();
    }
  });

  it('fails closed when a query-only client is used for session creation', async () => {
    let queryCount = 0;
    const queryOnlyClient = {
      query: async () => {
        queryCount += 1;
        return { rows: [] };
      },
    } as Parameters<typeof createSessionRepository>[0];

    const repository = createSessionRepository(queryOnlyClient);

    await expect(
      repository.createSession({
        familyId: '00000000-0000-4000-8000-000000000201',
        childId: '00000000-0000-4000-8000-000000000202',
        actorRole: 'Child_Learner',
        tokenHash: 'token-hash',
        verifiedPinHash: 'scrypt:salt:digest',
        expiresAt: new Date('2026-11-30T13:00:00.000Z'),
        now: new Date('2026-11-30T12:00:00.000Z'),
      })
    ).rejects.toThrow('transaction support is required');

    expect(queryCount).toBe(0);
  });
});
