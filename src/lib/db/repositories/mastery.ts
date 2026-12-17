/**
 * Mastery Repository (SPEC-001 AC-1.1.1)
 */

import type { QueryClient } from '../query-client';

export interface MasteryRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string;
  status: 'unseen' | 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review';
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
  nextReviewAt: Date | null;
  lastEvidenceAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MasteryRepository {
  countByChild(familyId: string, childId: string): Promise<number>;
  getByChild(familyId: string, childId: string): Promise<MasteryRecord[]>;
  getByConcept(familyId: string, childId: string, conceptId: string): Promise<MasteryRecord | null>;
}

interface MasteryRow {
  id: string;
  family_id: string;
  child_id: string;
  concept_id: string;
  status: string;
  independent_accuracy: number | null;
  hint_reliance: number | null;
  confidence: number | null;
  next_review_at: Date | string | null;
  last_evidence_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toDate(value: Date | string | null): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

function mapMastery(row: MasteryRow): MasteryRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    conceptId: row.concept_id,
    status: row.status as MasteryRecord['status'],
    independentAccuracy: row.independent_accuracy,
    hintReliance: row.hint_reliance,
    confidence: row.confidence,
    nextReviewAt: toDate(row.next_review_at),
    lastEvidenceAt: toDate(row.last_evidence_at),
    createdAt: toDate(row.created_at)!,
    updatedAt: toDate(row.updated_at)!,
  };
}

export function createMasteryRepository(db: QueryClient): MasteryRepository {
  return {
    async countByChild(familyId, childId) {
      const result = await db.query<{ count: string }>(
        `select count(*) from concept_mastery where family_id = $1 and child_id = $2`,
        [familyId, childId],
      );
      return parseInt(result.rows[0]?.count ?? '0', 10);
    },

    async getByChild(familyId, childId) {
      const result = await db.query<MasteryRow>(
        `select id, family_id, child_id, concept_id, status, independent_accuracy,
                hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at
         from concept_mastery
         where family_id = $1 and child_id = $2
         order by created_at asc`,
        [familyId, childId],
      );
      return result.rows.map(mapMastery);
    },

    async getByConcept(familyId, childId, conceptId) {
      const result = await db.query<MasteryRow>(
        `select id, family_id, child_id, concept_id, status, independent_accuracy,
                hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at
         from concept_mastery
         where family_id = $1 and child_id = $2 and concept_id = $3
         limit 1`,
        [familyId, childId, conceptId],
      );
      const row = result.rows[0];
      return row ? mapMastery(row) : null;
    },
  };
}
