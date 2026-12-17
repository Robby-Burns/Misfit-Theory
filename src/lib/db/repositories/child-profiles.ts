/**
 * Child Profile Repository (SPEC-001 FR-001, §13)
 */

import type { QueryClient } from '../query-client';

export interface ChildProfileRecord {
  id: string;
  familyId: string;
  displayName: string;
  gradeLevel: string;
  defaultPreset: string;
  pinHash: string | null;
  pointsTotal: number;
  coinsBalance: number;
  preferences: Record<string, unknown>;
  familyCoopOptIn: boolean;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateChildProfileInput {
  familyId: string;
  displayName: string;
  gradeLevel: string;
  defaultPreset?: string;
  pinHash?: string | null;
  now: Date;
}

export interface UpdateChildProfileInput {
  id: string;
  familyId: string;
  displayName?: string;
  gradeLevel?: string;
  defaultPreset?: string;
  pinHash?: string | null;
  preferences?: Record<string, unknown>;
  familyCoopOptIn?: boolean;
  now: Date;
}

export interface ChildProfileRepository {
  findById(familyId: string, childId: string): Promise<ChildProfileRecord | null>;
  findByFamily(familyId: string): Promise<ChildProfileRecord[]>;
  create(input: CreateChildProfileInput): Promise<ChildProfileRecord>;
  update(input: UpdateChildProfileInput): Promise<ChildProfileRecord>;
  archive(familyId: string, childId: string, now: Date): Promise<void>;
}

interface ChildProfileRow {
  id: string;
  family_id: string;
  display_name: string;
  grade_level: string;
  default_preset: string;
  pin_hash: string | null;
  points_total: number;
  coins_balance: number;
  preferences: string | Record<string, unknown>;
  family_coop_opt_in: boolean;
  archived_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toDate(value: Date | string | null): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

function mapChildProfile(row: ChildProfileRow): ChildProfileRecord {
  let preferences: Record<string, unknown> = {};
  try {
    preferences = typeof row.preferences === 'string' ? JSON.parse(row.preferences) : row.preferences;
  } catch {
    preferences = {};
  }

  return {
    id: row.id,
    familyId: row.family_id,
    displayName: row.display_name,
    gradeLevel: row.grade_level,
    defaultPreset: row.default_preset,
    pinHash: row.pin_hash,
    pointsTotal: row.points_total,
    coinsBalance: row.coins_balance,
    preferences,
    familyCoopOptIn: row.family_coop_opt_in,
    archivedAt: toDate(row.archived_at),
    createdAt: toDate(row.created_at)!,
    updatedAt: toDate(row.updated_at)!,
  };
}

export function createChildProfileRepository(db: QueryClient): ChildProfileRepository {
  return {
    async findById(familyId, childId) {
      const result = await db.query<ChildProfileRow>(
        `select id, family_id, display_name, grade_level, default_preset, pin_hash,
                points_total, coins_balance, preferences, family_coop_opt_in,
                archived_at, created_at, updated_at
         from child_profiles
         where id = $1 and family_id = $2 and archived_at is null
         limit 1`,
        [childId, familyId],
      );
      const row = result.rows[0];
      return row ? mapChildProfile(row) : null;
    },

    async findByFamily(familyId) {
      const result = await db.query<ChildProfileRow>(
        `select id, family_id, display_name, grade_level, default_preset, pin_hash,
                points_total, coins_balance, preferences, family_coop_opt_in,
                archived_at, created_at, updated_at
         from child_profiles
         where family_id = $1 and archived_at is null
         order by created_at asc`,
        [familyId],
      );
      return result.rows.map(mapChildProfile);
    },

    async create(input) {
      const result = await db.query<ChildProfileRow>(
        `insert into child_profiles (
           family_id, display_name, grade_level, default_preset, pin_hash,
           points_total, coins_balance, preferences, family_coop_opt_in,
           created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, 0, 0, $6, $7, $8, $8)
         returning id, family_id, display_name, grade_level, default_preset, pin_hash,
                   points_total, coins_balance, preferences, family_coop_opt_in,
                   archived_at, created_at, updated_at`,
        [
          input.familyId,
          input.displayName,
          input.gradeLevel,
          input.defaultPreset ?? 'explorer',
          input.pinHash ?? null,
          JSON.stringify({}),
          false,
          input.now,
        ],
      );
      const row = result.rows[0];
      if (!row) throw new Error('child profile insert failed');
      return mapChildProfile(row);
    },

    async update(input) {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      if (input.displayName !== undefined) {
        updates.push(`display_name = $${paramIndex++}`);
        values.push(input.displayName);
      }
      if (input.gradeLevel !== undefined) {
        updates.push(`grade_level = $${paramIndex++}`);
        values.push(input.gradeLevel);
      }
      if (input.defaultPreset !== undefined) {
        updates.push(`default_preset = $${paramIndex++}`);
        values.push(input.defaultPreset);
      }
      if (input.pinHash !== undefined) {
        updates.push(`pin_hash = $${paramIndex++}`);
        values.push(input.pinHash);
      }
      if (input.preferences !== undefined) {
        updates.push(`preferences = $${paramIndex++}`);
        values.push(JSON.stringify(input.preferences));
      }
      if (input.familyCoopOptIn !== undefined) {
        updates.push(`family_coop_opt_in = $${paramIndex++}`);
        values.push(input.familyCoopOptIn);
      }

      if (updates.length === 0) {
        const existing = await this.findById(input.familyId, input.id);
        if (!existing) throw new Error('child profile not found');
        return existing;
      }

      updates.push(`updated_at = $${paramIndex++}`);
      values.push(input.now);
      values.push(input.id, input.familyId);

      const result = await db.query<ChildProfileRow>(
        `update child_profiles
         set ${updates.join(', ')}
         where id = $${paramIndex++} and family_id = $${paramIndex} and archived_at is null
         returning id, family_id, display_name, grade_level, default_preset, pin_hash,
                   points_total, coins_balance, preferences, family_coop_opt_in,
                   archived_at, created_at, updated_at`,
        values,
      );
      const row = result.rows[0];
      if (!row) throw new Error('child profile not found or archived');
      return mapChildProfile(row);
    },

    async archive(familyId, childId, now) {
      await db.query(
        `update child_profiles set archived_at = $1, updated_at = $1 where id = $2 and family_id = $3`,
        [now, childId, familyId],
      );
    },
  };
}
