import { randomBytes, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';

import { createSessionService } from '../../auth/sessions';
import { createAssignmentRepository } from './assignments';
import { createSessionRepository } from './sessions';

const SCHEMA_PATH = fileURLToPath(new URL('../schema.sql', import.meta.url));

function hashPin(pin: string, salt = randomBytes(16).toString('hex')): string {
  const digest = scryptSync(pin, salt, 64).toString('hex');
  return `scrypt:${salt}:${digest}`;
}

async function applySchema(db: PGlite): Promise<void> {
  const schemaSql = await readFile(SCHEMA_PATH, 'utf8');
  await db.exec(schemaSql);
}

async function seedFamilyWithSiblings(db: PGlite) {
  const familyId = '00000000-0000-4000-8000-000000000301';
  const childAId = '00000000-0000-4000-8000-000000000302';
  const childBId = '00000000-0000-4000-8000-000000000303';
  const assignmentAId = '00000000-0000-4000-8000-000000000304';
  const assignmentBId = '00000000-0000-4000-8000-000000000305';
  const missingAssignmentId = '00000000-0000-4000-8000-000000000399';

  await db.query('insert into families (id, display_name) values ($1, $2)', [
    familyId,
    'Isolation Family',
  ]);
  await db.query(
    `insert into child_profiles (id, family_id, display_name, grade_level, pin_hash)
     values ($1, $2, $3, $4, $5), ($6, $2, $7, $8, $9)`,
    [childAId, familyId, 'Child A', '3', hashPin('3333'), childBId, 'Child B', '4', hashPin('4444')]
  );
  await db.query(
    `insert into assignments (id, family_id, child_id, title, status)
     values ($1, $2, $3, $4, $5), ($6, $2, $7, $8, $9)`,
    [
      assignmentAId,
      familyId,
      childAId,
      'Child A Assignment',
      'assigned',
      assignmentBId,
      childBId,
      'Sibling Secret Assignment',
      'assigned',
    ]
  );

  return {
    familyId,
    childAId,
    childBId,
    assignmentAId,
    assignmentBId,
    missingAssignmentId,
  };
}

function denialShape(error: unknown) {
  if (error && typeof error === 'object') {
    const record = error as { status?: unknown; code?: unknown; message?: unknown };
    return {
      status: record.status,
      code: record.code,
      message: record.message,
    };
  }
  return { status: undefined, code: undefined, message: String(error) };
}

describe('AC-1.1.2 child-scoped assignment reads', () => {
  it('returns the same generic 403 for sibling-owned and nonexistent assignment reads', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, childBId, assignmentBId, missingAssignmentId } =
        await seedFamilyWithSiblings(db);

      const sessionRepository = createSessionRepository(db);
      const sessionService = createSessionService(sessionRepository, {
        tokenFactory: () => 'token-child-a',
      });
      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '3333',
        now: new Date('2026-11-30T13:00:00.000Z'),
      });

      const session = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T13:00:01.000Z'),
      });
      expect(session).not.toBeNull();

      const assignments = createAssignmentRepository(db);

      const requestedOtherChildRead = assignments.getForChild(session!, childBId, assignmentBId);
      const manipulatedAssignmentRead = assignments.getForChild(session!, childAId, assignmentBId);
      const nonexistentRead = assignments.getForChild(session!, childAId, missingAssignmentId);

      await expect(requestedOtherChildRead).rejects.toMatchObject({ status: 403 });
      await expect(manipulatedAssignmentRead).rejects.toMatchObject({
        status: 403,
      });
      await expect(nonexistentRead).rejects.toMatchObject({ status: 403 });

      const [requestedOtherChildError, manipulatedAssignmentError, missingError] =
        await Promise.all([
          requestedOtherChildRead.catch((error: unknown) => error),
          manipulatedAssignmentRead.catch((error: unknown) => error),
          nonexistentRead.catch((error: unknown) => error),
        ]);

      const genericForbidden = {
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden',
      };

      expect(denialShape(requestedOtherChildError)).toEqual(genericForbidden);
      expect(denialShape(manipulatedAssignmentError)).toEqual(genericForbidden);
      expect(denialShape(missingError)).toEqual(genericForbidden);
    } finally {
      await db.close();
    }
  });

  it('rejects forged session-shaped objects and only accepts server-resolved session identity', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, assignmentAId } = await seedFamilyWithSiblings(db);

      const sessionRepository = createSessionRepository(db);
      const sessionService = createSessionService(sessionRepository, {
        tokenFactory: () => 'token-child-a',
      });
      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '3333',
        now: new Date('2026-11-30T14:00:00.000Z'),
      });

      const session = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T14:00:01.000Z'),
      });
      expect(session).not.toBeNull();

      const assignments = createAssignmentRepository(db);

      await expect(
        assignments.getForChild(session!, childAId, assignmentAId)
      ).resolves.toMatchObject({
        id: assignmentAId,
        familyId,
        childId: childAId,
      });

      const forgedSession = {
        familyId,
        childId: childAId,
        actorRole: 'Child_Learner' as const,
      };

      await expect(
        assignments.getForChild(forgedSession, childAId, assignmentAId)
      ).rejects.toMatchObject({ status: 403 });

      const forgedError = await assignments
        .getForChild(forgedSession, childAId, assignmentAId)
        .catch((error: unknown) => error);

      expect(denialShape(forgedError)).toEqual({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden',
      });
    } finally {
      await db.close();
    }
  });

  it('returns the same generic 403 for sibling assignment mutation attempts and leaves the sibling record unchanged', async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, childBId, assignmentBId } = await seedFamilyWithSiblings(db);

      const sessionRepository = createSessionRepository(db);
      const sessionService = createSessionService(sessionRepository, {
        tokenFactory: () => 'token-child-a',
      });
      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '3333',
        now: new Date('2026-11-30T15:00:00.000Z'),
      });

      const session = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T15:00:01.000Z'),
      });
      expect(session).not.toBeNull();

      const assignments = createAssignmentRepository(db) as ReturnType<
        typeof createAssignmentRepository
      > & {
        updateStatus?: (
          session: unknown,
          requestedChildId: string,
          assignmentId: string,
          status: string
        ) => Promise<unknown>;
      };

      expect(typeof assignments.updateStatus).toBe('function');

      const manipulatedAssignmentUpdate = assignments.updateStatus!(
        session!,
        childAId,
        assignmentBId,
        'completed'
      );
      const requestedOtherChildUpdate = assignments.updateStatus!(
        session!,
        childBId,
        assignmentBId,
        'completed'
      );

      await expect(manipulatedAssignmentUpdate).rejects.toMatchObject({
        status: 403,
      });
      await expect(requestedOtherChildUpdate).rejects.toMatchObject({
        status: 403,
      });

      const [manipulatedError, requestedOtherChildError] = await Promise.all([
        manipulatedAssignmentUpdate.catch((error: unknown) => error),
        requestedOtherChildUpdate.catch((error: unknown) => error),
      ]);

      const genericForbidden = {
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden',
      };
      expect(denialShape(manipulatedError)).toEqual(genericForbidden);
      expect(denialShape(requestedOtherChildError)).toEqual(genericForbidden);

      const persisted = await db.query<{ status: string }>(
        'select status from assignments where id = $1',
        [assignmentBId]
      );
      expect(persisted.rows[0]?.status).toBe('assigned');
    } finally {
      await db.close();
    }
  });

  it("lists only the active child's assignments and rejects cross-child list requests with generic 403", async () => {
    const db = await PGlite.create();

    try {
      await applySchema(db);
      const { familyId, childAId, childBId, assignmentAId, assignmentBId } =
        await seedFamilyWithSiblings(db);

      const sessionRepository = createSessionRepository(db);
      const sessionService = createSessionService(sessionRepository, {
        tokenFactory: () => 'token-child-a',
      });
      const created = await sessionService.createChildSession({
        familyId,
        childId: childAId,
        childPin: '3333',
        now: new Date('2026-11-30T16:00:00.000Z'),
      });

      const session = await sessionService.resolveSession({
        token: created.token,
        now: new Date('2026-11-30T16:00:01.000Z'),
      });
      expect(session).not.toBeNull();

      const assignments = createAssignmentRepository(db) as ReturnType<
        typeof createAssignmentRepository
      > & {
        listForChild?: (
          session: unknown,
          requestedChildId: string
        ) => Promise<Array<{ id: string }>>;
      };

      expect(typeof assignments.listForChild).toBe('function');

      const ownList = await assignments.listForChild!(session!, childAId);
      expect(ownList.map(assignment => assignment.id)).toEqual([assignmentAId]);
      expect(ownList.some(assignment => assignment.id === assignmentBId)).toBe(false);

      const crossChildList = assignments.listForChild!(session!, childBId);
      await expect(crossChildList).rejects.toMatchObject({ status: 403 });

      const crossChildError = await crossChildList.catch((error: unknown) => error);
      expect(denialShape(crossChildError)).toEqual({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden',
      });
    } finally {
      await db.close();
    }
  });
});
