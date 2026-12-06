import type { QueryClient } from "../query-client";

export type ActorRole = "Parent_Admin" | "Child_Learner";

export interface SessionRecord {
  id: string;
  familyId: string;
  childId: string | null;
  actorRole: ActorRole;
  tokenHash: string;
  parentElevated: boolean;
  rotatedFrom: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface ChildProfileRecord {
  id: string;
  familyId: string;
  pinHash: string | null;
}

export interface CreateSessionInput {
  familyId: string;
  childId: string;
  actorRole: ActorRole;
  tokenHash: string;
  verifiedPinHash: string;
  expiresAt: Date;
  rotatedFrom?: string | null;
  now: Date;
}

export interface CreateParentSessionInput {
  familyId: string;
  actorRole: "Parent_Admin";
  tokenHash: string;
  expiresAt: Date;
  now: Date;
}

export interface SessionRepository {
  findActiveChildProfile(
    familyId: string,
    childId: string,
  ): Promise<ChildProfileRecord | null>;
  createSession(input: CreateSessionInput): Promise<SessionRecord>;
  createParentSession(input: CreateParentSessionInput): Promise<SessionRecord>;
  findActiveSessionByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<SessionRecord | null>;
  rotateChildSession(input: {
    currentTokenHash: string;
    targetChildId: string;
    targetPinHash: string;
    newTokenHash: string;
    now: Date;
    expiresAt: Date;
  }): Promise<SessionRecord | null>;
}

interface SessionRow {
  id: string;
  family_id: string;
  child_id: string | null;
  actor_role: ActorRole;
  token_hash: string;
  parent_elevated: boolean;
  rotated_from: string | null;
  expires_at: Date | string;
  revoked_at: Date | string | null;
  created_at: Date | string;
}

interface ChildProfileRow {
  id: string;
  family_id: string;
  pin_hash: string | null;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapSession(row: SessionRow): SessionRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    actorRole: row.actor_role,
    tokenHash: row.token_hash,
    parentElevated: row.parent_elevated,
    rotatedFrom: row.rotated_from,
    expiresAt: toDate(row.expires_at),
    revokedAt: row.revoked_at ? toDate(row.revoked_at) : null,
    createdAt: toDate(row.created_at),
  };
}

async function withTransaction<T>(
  client: QueryClient,
  fn: (tx: QueryClient) => Promise<T>,
): Promise<T> {
  if (!client.transaction) {
    throw new Error("transaction support is required");
  }
  return client.transaction(fn);
}

export function createSessionRepository(db: QueryClient): SessionRepository {
  return {
    async findActiveChildProfile(familyId, childId) {
      const result = await db.query<ChildProfileRow>(
        `select id, family_id, pin_hash
         from child_profiles
         where id = $1 and family_id = $2 and archived_at is null
         limit 1`,
        [childId, familyId],
      );
      const row = result.rows[0];
      if (!row) return null;
      return {
        id: row.id,
        familyId: row.family_id,
        pinHash: row.pin_hash,
      };
    },

    async createSession(input) {
      return withTransaction(db, async (tx) => {
        const child = await tx.query<ChildProfileRow>(
          `select id, family_id, pin_hash
           from child_profiles
           where id = $1
             and family_id = $2
             and archived_at is null
             and pin_hash = $3
           for update`,
          [input.childId, input.familyId, input.verifiedPinHash],
        );
        const childRow = child.rows[0];
        if (!childRow) {
          throw new Error("invalid child credentials");
        }

        const result = await tx.query<SessionRow>(
          `insert into sessions (
            family_id, child_id, actor_role, token_hash, parent_elevated,
            rotated_from, expires_at, created_at
          )
          values ($1, $2, $3, $4, false, $5, $6, $7)
          returning id, family_id, child_id, actor_role, token_hash,
            parent_elevated, rotated_from, expires_at, revoked_at, created_at`,
          [
            input.familyId,
            input.childId,
            input.actorRole,
            input.tokenHash,
            input.rotatedFrom ?? null,
            input.expiresAt,
            input.now,
          ],
        );
        const row = result.rows[0];
        if (!row) {
          throw new Error("session insert failed");
        }
        return mapSession(row);
      });
    },

    async createParentSession(input) {
      return withTransaction(db, async (tx) => {
        const result = await tx.query<SessionRow>(
          `insert into sessions (
            family_id, child_id, actor_role, token_hash, parent_elevated,
            rotated_from, expires_at, created_at
          )
          values ($1, null, $2, $3, true, null, $4, $5)
          returning id, family_id, child_id, actor_role, token_hash,
            parent_elevated, rotated_from, expires_at, revoked_at, created_at`,
          [
            input.familyId,
            input.actorRole,
            input.tokenHash,
            input.expiresAt,
            input.now,
          ],
        );
        const row = result.rows[0];
        if (!row) {
          throw new Error("parent session insert failed");
        }
        return mapSession(row);
      });
    },

    async findActiveSessionByTokenHash(tokenHash, now) {
      const result = await db.query<SessionRow>(
        `select id, family_id, child_id, actor_role, token_hash,
          parent_elevated, rotated_from, expires_at, revoked_at, created_at
         from sessions
         where token_hash = $1
           and revoked_at is null
           and expires_at > $2
         limit 1`,
        [tokenHash, now],
      );
      const row = result.rows[0];
      return row ? mapSession(row) : null;
    },

    async rotateChildSession(input) {
      return withTransaction(db, async (tx) => {
        const current = await tx.query<SessionRow>(
          `select id, family_id, child_id, actor_role, token_hash,
            parent_elevated, rotated_from, expires_at, revoked_at, created_at
           from sessions
           where token_hash = $1
             and revoked_at is null
             and expires_at > $2
             and actor_role = 'Child_Learner'
           for update`,
          [input.currentTokenHash, input.now],
        );
        const currentRow = current.rows[0];
        if (!currentRow || !currentRow.child_id) {
          return null;
        }

        const target = await tx.query<ChildProfileRow>(
          `select id, family_id, pin_hash
           from child_profiles
           where id = $1
             and family_id = $2
             and archived_at is null
             and pin_hash = $3
           for update`,
          [input.targetChildId, currentRow.family_id, input.targetPinHash],
        );
        const targetRow = target.rows[0];
        if (!targetRow) {
          return null;
        }

        await tx.query(
          `update sessions
           set revoked_at = $2
           where id = $1 and revoked_at is null`,
          [currentRow.id, input.now],
        );

        const inserted = await tx.query<SessionRow>(
          `insert into sessions (
            family_id, child_id, actor_role, token_hash, parent_elevated,
            rotated_from, expires_at, created_at
          )
          values ($1, $2, 'Child_Learner', $3, false, $4, $5, $6)
          returning id, family_id, child_id, actor_role, token_hash,
            parent_elevated, rotated_from, expires_at, revoked_at, created_at`,
          [
            currentRow.family_id,
            targetRow.id,
            input.newTokenHash,
            currentRow.id,
            input.expiresAt,
            input.now,
          ],
        );
        const insertedRow = inserted.rows[0];
        if (!insertedRow) {
          throw new Error("session rotation insert failed");
        }
        return mapSession(insertedRow);
      });
    },
  };
}
