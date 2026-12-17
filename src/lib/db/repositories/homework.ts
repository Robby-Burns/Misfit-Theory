import { isSessionIdentity } from '../../auth/session-context';
import type { QueryClient } from '../query-client';

export interface HomeworkSessionRecord {
  id: string;
  familyId: string;
  childId: string;
  title: string | null;
  status: string;
  dueAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface HomeworkItemRecord {
  id: string;
  familyId: string;
  childId: string;
  homeworkSessionId: string | null;
  conceptId: string | null;
  problemNumber: string | null;
  rawText: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
  confirmedByUser: boolean;
  hasSemanticConflict: boolean;
  rawImageRef: string | null;
  rawOcrJson: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface OcrExtractionRecord {
  id: string;
  familyId: string;
  childId: string;
  homeworkItemId: string | null;
  rawImageRef: string | null;
  rawOcrJson: Record<string, unknown>;
  perElementConfidence: Record<string, unknown>;
  ocrStatus: 'OCR_PENDING' | 'OCR_NEEDS_CONFIRMATION' | 'OCR_READY' | 'OCR_FAILED' | 'OCR_MANUAL_FALLBACK';
  createdAt: Date;
  updatedAt: Date;
}

export interface HomeworkSessionScope {
  familyId: string;
  childId: string | null;
  actorRole: 'Parent_Admin' | 'Child_Learner';
}

export interface CreateHomeworkSessionInput {
  familyId: string;
  childId: string;
  title: string | null;
  status: string;
  dueAt: Date | null;
  now: Date;
}

export interface CreateHomeworkItemInput {
  familyId: string;
  childId: string;
  homeworkSessionId: string | null;
  conceptId: string | null;
  problemNumber: string | null;
  rawText: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
  confirmedByUser: boolean;
  hasSemanticConflict: boolean;
  rawImageRef: string | null;
  rawOcrJson: Record<string, unknown>;
  now: Date;
}

export interface CreateOcrExtractionInput {
  familyId: string;
  childId: string;
  homeworkItemId: string | null;
  rawImageRef: string | null;
  rawOcrJson: Record<string, unknown>;
  perElementConfidence: Record<string, unknown>;
  ocrStatus: 'OCR_PENDING' | 'OCR_NEEDS_CONFIRMATION' | 'OCR_READY' | 'OCR_FAILED' | 'OCR_MANUAL_FALLBACK';
  now: Date;
}

export interface UpdateHomeworkItemInput {
  confirmedByUser?: boolean;
  confirmedText?: string;
  corrections?: Record<string, unknown>;
  confirmedElements?: Record<string, unknown>;
  hasSemanticConflict?: boolean;
  now: Date;
}

export interface HomeworkRepository {
  createHomeworkSession(input: CreateHomeworkSessionInput): Promise<HomeworkSessionRecord>;
  getHomeworkSession(session: unknown, homeworkSessionId: string): Promise<HomeworkSessionRecord>;
  listRecentHomeworkSessions(session: unknown, childId: string, limit?: number): Promise<HomeworkSessionRecord[]>;
  createHomeworkItem(input: CreateHomeworkItemInput): Promise<HomeworkItemRecord>;
  getHomeworkItems(session: unknown, homeworkSessionId: string): Promise<HomeworkItemRecord[]>;
  getHomeworkItem(session: unknown, homeworkSessionId: string, itemId: string): Promise<HomeworkItemRecord>;
  updateHomeworkItem(session: unknown, homeworkSessionId: string, itemId: string, input: UpdateHomeworkItemInput): Promise<HomeworkItemRecord>;
  createOcrExtraction(input: CreateOcrExtractionInput): Promise<OcrExtractionRecord>;
  getOcrExtraction(session: unknown, homeworkItemId: string): Promise<OcrExtractionRecord | null>;
  updateOcrExtractionStatus(session: unknown, extractionId: string, status: OcrExtractionRecord['ocrStatus'], now: Date): Promise<OcrExtractionRecord>;
}

interface HomeworkSessionRow {
  id: string;
  family_id: string;
  child_id: string;
  title: string | null;
  status: string;
  due_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface HomeworkItemRow {
  id: string;
  family_id: string;
  child_id: string;
  homework_session_id: string | null;
  concept_id: string | null;
  problem_number: string | null;
  raw_text: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
  confirmed_by_user: boolean;
  has_semantic_conflict: boolean;
  raw_image_ref: string | null;
  raw_ocr_json: Record<string, unknown>;
  created_at: Date | string;
  updated_at: Date | string;
}

interface OcrExtractionRow {
  id: string;
  family_id: string;
  child_id: string;
  homework_item_id: string | null;
  raw_image_ref: string | null;
  raw_ocr_json: Record<string, unknown>;
  per_element_confidence: Record<string, unknown>;
  ocr_status: 'OCR_PENDING' | 'OCR_NEEDS_CONFIRMATION' | 'OCR_READY' | 'OCR_FAILED' | 'OCR_MANUAL_FALLBACK';
  created_at: Date | string;
  updated_at: Date | string;
}

class ForbiddenError extends Error {
  readonly status = 403;
  readonly code = 'FORBIDDEN';
  constructor() {
    super('Forbidden');
    this.name = 'ForbiddenError';
  }
}

function toDate(value: Date | string | null): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

function mapHomeworkSession(row: HomeworkSessionRow): HomeworkSessionRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    title: row.title,
    status: row.status,
    dueAt: toDate(row.due_at),
    createdAt: toDate(row.created_at)!,
    updatedAt: toDate(row.updated_at)!,
  };
}

function mapHomeworkItem(row: HomeworkItemRow): HomeworkItemRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    homeworkSessionId: row.homework_session_id,
    conceptId: row.concept_id,
    problemNumber: row.problem_number,
    rawText: row.raw_text,
    confidence: row.confidence,
    confirmedByUser: row.confirmed_by_user,
    hasSemanticConflict: row.has_semantic_conflict,
    rawImageRef: row.raw_image_ref,
    rawOcrJson: row.raw_ocr_json,
    createdAt: toDate(row.created_at)!,
    updatedAt: toDate(row.updated_at)!,
  };
}

function mapOcrExtraction(row: OcrExtractionRow): OcrExtractionRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    homeworkItemId: row.homework_item_id,
    rawImageRef: row.raw_image_ref,
    rawOcrJson: row.raw_ocr_json,
    perElementConfidence: row.per_element_confidence,
    ocrStatus: row.ocr_status,
    createdAt: toDate(row.created_at)!,
    updatedAt: toDate(row.updated_at)!,
  };
}

function isAuthorizedChildSession(
  session: unknown,
  requestedChildId: string
): session is HomeworkSessionScope & { childId: string } {
  return (
    isSessionIdentity(session) &&
    session.actorRole === 'Child_Learner' &&
    typeof session.childId === 'string' &&
    session.childId.length > 0 &&
    session.childId === requestedChildId
  );
}

export function createHomeworkRepository(db: QueryClient): HomeworkRepository {
  return {
    async createHomeworkSession(input) {
      const result = await db.query<HomeworkSessionRow>(
        `insert into homework_sessions (family_id, child_id, title, status, due_at, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $6)
         returning id, family_id, child_id, title, status, due_at, created_at, updated_at`,
        [
          input.familyId,
          input.childId,
          input.title,
          input.status,
          input.dueAt,
          input.now,
        ]
      );
      const row = result.rows[0];
      if (!row) throw new Error('homework session insert failed');
      return mapHomeworkSession(row);
    },

    async getHomeworkSession(session, homeworkSessionId) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const result = await db.query<HomeworkSessionRow>(
        `select id, family_id, child_id, title, status, due_at, created_at, updated_at
         from homework_sessions
         where id = $1
           and family_id = $2
           and child_id = $3
         limit 1`,
        [homeworkSessionId, session.familyId, session.childId]
      );
      const row = result.rows[0];
      if (!row) throw new ForbiddenError();
      return mapHomeworkSession(row);
    },

    async listRecentHomeworkSessions(session, childId, limit = 20) {
      if (!isAuthorizedChildSession(session, childId)) {
        throw new ForbiddenError();
      }

      const result = await db.query<HomeworkSessionRow>(
        `select id, family_id, child_id, title, status, due_at, created_at, updated_at
         from homework_sessions
         where family_id = $1
           and child_id = $2
         order by created_at desc
         limit $3`,
        [session.familyId, session.childId, limit]
      );
      return result.rows.map(mapHomeworkSession);
    },

    async createHomeworkItem(input) {
      const result = await db.query<HomeworkItemRow>(
        `insert into homework_items (
           family_id, child_id, homework_session_id, concept_id, problem_number,
           raw_text, confidence, confirmed_by_user, has_semantic_conflict,
           raw_image_ref, raw_ocr_json, created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12)
         returning id, family_id, child_id, homework_session_id, concept_id, problem_number,
                   raw_text, confidence, confirmed_by_user, has_semantic_conflict,
                   raw_image_ref, raw_ocr_json, created_at, updated_at`,
        [
          input.familyId,
          input.childId,
          input.homeworkSessionId,
          input.conceptId,
          input.problemNumber,
          input.rawText,
          input.confidence,
          input.confirmedByUser,
          input.hasSemanticConflict,
          input.rawImageRef,
          JSON.stringify(input.rawOcrJson),
          input.now,
        ]
      );
      const row = result.rows[0];
      if (!row) throw new Error('homework item insert failed');
      return mapHomeworkItem(row);
    },

    async getHomeworkItems(session, homeworkSessionId) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      // Verify the homework session belongs to this child
      const sessionCheck = await db.query<{ id: string }>(
        `select id from homework_sessions where id = $1 and family_id = $2 and child_id = $3 limit 1`,
        [homeworkSessionId, session.familyId, session.childId]
      );
      if (!sessionCheck.rows[0]) throw new ForbiddenError();

      const result = await db.query<HomeworkItemRow>(
        `select id, family_id, child_id, homework_session_id, concept_id, problem_number,
                raw_text, confidence, confirmed_by_user, has_semantic_conflict,
                raw_image_ref, raw_ocr_json, created_at, updated_at
         from homework_items
         where homework_session_id = $1
           and family_id = $2
           and child_id = $3
         order by created_at asc, id asc`,
        [homeworkSessionId, session.familyId, session.childId]
      );
      return result.rows.map(mapHomeworkItem);
    },

    async getHomeworkItem(session, homeworkSessionId, itemId) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const result = await db.query<HomeworkItemRow>(
        `select id, family_id, child_id, homework_session_id, concept_id, problem_number,
                raw_text, confidence, confirmed_by_user, has_semantic_conflict,
                raw_image_ref, raw_ocr_json, created_at, updated_at
         from homework_items
         where id = $1
           and homework_session_id = $2
           and family_id = $3
           and child_id = $4
         limit 1`,
        [itemId, homeworkSessionId, session.familyId, session.childId]
      );
      const row = result.rows[0];
      if (!row) throw new ForbiddenError();
      return mapHomeworkItem(row);
    },

    async updateHomeworkItem(session, homeworkSessionId, itemId, input) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const updates: string[] = [];
      const params: unknown[] = [];
      let paramIndex = 1;

      if (input.confirmedByUser !== undefined) {
        updates.push(`confirmed_by_user = $${paramIndex++}`);
        params.push(input.confirmedByUser);
      }
      if (input.confirmedText !== undefined) {
        updates.push(`raw_text = $${paramIndex++}`);
        params.push(input.confirmedText);
      }
      if (input.corrections !== undefined) {
        updates.push(`raw_ocr_json = jsonb_set(raw_ocr_json, '{child_corrections}', $${paramIndex++}::jsonb)`);
        params.push(JSON.stringify(input.corrections));
      }
      if (input.confirmedElements !== undefined) {
        updates.push(`raw_ocr_json = jsonb_set(raw_ocr_json, '{confirmed_elements}', $${paramIndex++}::jsonb)`);
        params.push(JSON.stringify(input.confirmedElements));
      }
      if (input.hasSemanticConflict !== undefined) {
        updates.push(`has_semantic_conflict = $${paramIndex++}`);
        params.push(input.hasSemanticConflict);
      }

      if (updates.length === 0) {
        // Just fetch current
        return this.getHomeworkItem(session, homeworkSessionId, itemId);
      }

      updates.push(`updated_at = $${paramIndex++}`);
      params.push(input.now);

      params.push(itemId, homeworkSessionId, session.familyId, session.childId);

      const result = await db.query<HomeworkItemRow>(
        `update homework_items
         set ${updates.join(', ')}
         where id = $${paramIndex++}
           and homework_session_id = $${paramIndex++}
           and family_id = $${paramIndex++}
           and child_id = $${paramIndex}
         returning id, family_id, child_id, homework_session_id, concept_id, problem_number,
                   raw_text, confidence, confirmed_by_user, has_semantic_conflict,
                   raw_image_ref, raw_ocr_json, created_at, updated_at`,
        params
      );
      const row = result.rows[0];
      if (!row) throw new ForbiddenError();
      return mapHomeworkItem(row);
    },

    async createOcrExtraction(input) {
      const result = await db.query<OcrExtractionRow>(
        `insert into ocr_extractions (
           family_id, child_id, homework_item_id, raw_image_ref, raw_ocr_json,
           per_element_confidence, ocr_status, created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $8)
         returning id, family_id, child_id, homework_item_id, raw_image_ref, raw_ocr_json,
                   per_element_confidence, ocr_status, created_at, updated_at`,
        [
          input.familyId,
          input.childId,
          input.homeworkItemId,
          input.rawImageRef,
          JSON.stringify(input.rawOcrJson),
          JSON.stringify(input.perElementConfidence),
          input.ocrStatus,
          input.now,
        ]
      );
      const row = result.rows[0];
      if (!row) throw new Error('ocr extraction insert failed');
      return mapOcrExtraction(row);
    },

    async getOcrExtraction(session, homeworkItemId) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const result = await db.query<OcrExtractionRow>(
        `select id, family_id, child_id, homework_item_id, raw_image_ref, raw_ocr_json,
                per_element_confidence, ocr_status, created_at, updated_at
         from ocr_extractions
         where homework_item_id = $1
           and family_id = $2
           and child_id = $3
         order by created_at desc
         limit 1`,
        [homeworkItemId, session.familyId, session.childId]
      );
      const row = result.rows[0];
      return row ? mapOcrExtraction(row) : null;
    },

    async updateOcrExtractionStatus(session, extractionId, status, now) {
      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const result = await db.query<OcrExtractionRow>(
        `update ocr_extractions
         set ocr_status = $2, updated_at = $3
         where id = $1
           and family_id = $4
           and child_id = $5
         returning id, family_id, child_id, homework_item_id, raw_image_ref, raw_ocr_json,
                   per_element_confidence, ocr_status, created_at, updated_at`,
        [extractionId, status, now, session.familyId, session.childId]
      );
      const row = result.rows[0];
      if (!row) throw new ForbiddenError();
      return mapOcrExtraction(row);
    },
  };
}
