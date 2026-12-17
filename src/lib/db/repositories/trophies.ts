/**
 * Trophy Repository (SPEC-001 §15)
 */

import type { QueryClient } from '../query-client';

export interface TrophyRecord {
  id: string;
  familyId: string;
  childId: string;
  artifactKey: string;
  title: string;
  earnedAt: Date;
  metadata: Record<string, unknown>;
}

export interface TrophyRepository {
  countByChild(familyId: string, childId: string): Promise<number>;
  getByChild(familyId: string, childId: string): Promise<TrophyRecord[]>;
}

interface TrophyRow {
  id: string;
  family_id: string;
  child_id: string;
  artifact_key: string;
  title: string;
  earned_at: Date | string;
  metadata: string | Record<string, unknown>;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapTrophy(row: TrophyRow): TrophyRecord {
  let metadata: Record<string, unknown> = {};
  try {
    metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata;
  } catch {
    metadata = {};
  }
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    artifactKey: row.artifact_key,
    title: row.title,
    earnedAt: toDate(row.earned_at),
    metadata,
  };
}

export function createTrophyRepository(db: QueryClient): TrophyRepository {
  return {
    async countByChild(familyId, childId) {
      const result = await db.query<{ count: string }>(
        `select count(*) from trophy_artifacts where family_id = $1 and child_id = $2`,
        [familyId, childId],
      );
      return parseInt(result.rows[0]?.count ?? '0', 10);
    },

    async getByChild(familyId, childId) {
      const result = await db.query<TrophyRow>(
        `select id, family_id, child_id, artifact_key, title, earned_at, metadata
         from trophy_artifacts
         where family_id = $1 and child_id = $2
         order by earned_at desc`,
        [familyId, childId],
      );
      return result.rows.map(mapTrophy);
    },
  };
}
