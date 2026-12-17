import type { QueryClient } from '../query-client';
import { isSessionIdentity } from '../../auth/session-context';
import { logger, generateRequestId, hashChildId } from '../../logger';

export interface TutorSessionRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string | null;
  homeworkItemId: string | null;
  campaignId: string | null;
  state: string;
  currentProblem: Record<string, unknown>;
  hintsUsed: number;
  parallelExampleActive: boolean;
  parallelProblemId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTutorSessionInput {
  familyId: string;
  childId: string;
  conceptId: string | null;
  homeworkItemId: string | null;
  campaignId: string | null;
  initialProblem: Record<string, unknown>;
  now: Date;
}

export interface UpdateTutorSessionInput {
  state?: string;
  currentProblem?: Record<string, unknown>;
  hintsUsed?: number;
  parallelExampleActive?: boolean;
  parallelProblemId?: string | null;
  now: Date;
}

export interface TutorSessionScope {
  familyId: string;
  childId: string | null;
  actorRole: 'Parent_Admin' | 'Child_Learner';
}

class ForbiddenError extends Error {
  readonly status = 403;
  readonly code = 'FORBIDDEN';
  constructor() {
    super('Forbidden');
    this.name = 'ForbiddenError';
  }
}

interface TutorSessionRow {
  id: string;
  family_id: string;
  child_id: string;
  concept_id: string | null;
  homework_item_id: string | null;
  campaign_id: string | null;
  state: string;
  current_problem: Record<string, unknown>;
  hints_used: number;
  parallel_example_active: boolean;
  parallel_problem_id: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapTutorSession(row: TutorSessionRow): TutorSessionRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    conceptId: row.concept_id,
    homeworkItemId: row.homework_item_id,
    campaignId: row.campaign_id,
    state: row.state,
    currentProblem: row.current_problem,
    hintsUsed: row.hints_used,
    parallelExampleActive: row.parallel_example_active,
    parallelProblemId: row.parallel_problem_id,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function isAuthorizedChildSession(
  session: unknown,
  requestedChildId: string
): session is TutorSessionScope & { childId: string } {
  return (
    isSessionIdentity(session) &&
    session.actorRole === 'Child_Learner' &&
    typeof session.childId === 'string' &&
    session.childId.length > 0 &&
    session.childId === requestedChildId
  );
}

export interface TutorRepository {
  createTutorSession(input: CreateTutorSessionInput): Promise<TutorSessionRecord>;
  getTutorSession(session: unknown, tutorSessionId: string): Promise<TutorSessionRecord>;
  updateTutorSession(session: unknown, tutorSessionId: string, input: UpdateTutorSessionInput): Promise<TutorSessionRecord>;
  listTutorSessions(session: unknown, childId: string, limit?: number): Promise<TutorSessionRecord[]>;
}

export function createTutorRepository(db: QueryClient): TutorRepository {
  return {
    async createTutorSession(input) {
      const requestId = generateRequestId();
      const startTime = Date.now();

      const result = await db.query<TutorSessionRow>(
        `insert into tutor_sessions (
           family_id, child_id, concept_id, homework_item_id, campaign_id,
           state, current_problem, hints_used, parallel_example_active, parallel_problem_id,
           created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)
         returning id, family_id, child_id, concept_id, homework_item_id, campaign_id,
                   state, current_problem, hints_used, parallel_example_active, parallel_problem_id,
                   created_at, updated_at`,
        [
          input.familyId,
          input.childId,
          input.conceptId,
          input.homeworkItemId,
          input.campaignId,
          'INDEPENDENT_ATTEMPT',
          JSON.stringify(input.initialProblem),
          0,
          false,
          null,
          input.now,
        ]
      );

      const row = result.rows[0];
      if (!row) throw new Error('tutor session insert failed');

      logger.info({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: input.familyId,
        actor_role: 'Child_Learner',
        child_id_hash: hashChildId(input.childId),
        route_or_job: 'createTutorSession',
        latency_ms: Date.now() - startTime,
        message: 'Tutor session created',
      });

      return mapTutorSession(row);
    },

    async getTutorSession(session, tutorSessionId) {
      const requestId = generateRequestId();
      const startTime = Date.now();

      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const result = await db.query<TutorSessionRow>(
        `select id, family_id, child_id, concept_id, homework_item_id, campaign_id,
                state, current_problem, hints_used, parallel_example_active, parallel_problem_id,
                created_at, updated_at
         from tutor_sessions
         where id = $1
           and family_id = $2
           and child_id = $3
         limit 1`,
        [tutorSessionId, session.familyId, session.childId]
      );

      const row = result.rows[0];
      if (!row) throw new ForbiddenError();

      logger.info({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'getTutorSession',
        latency_ms: Date.now() - startTime,
        message: 'Tutor session fetched',
      });

      return mapTutorSession(row);
    },

    async updateTutorSession(session, tutorSessionId, input) {
      const requestId = generateRequestId();
      const startTime = Date.now();

      if (!isSessionIdentity(session) || session.actorRole !== 'Child_Learner' || !session.childId) {
        throw new ForbiddenError();
      }

      const updates: string[] = [];
      const params: unknown[] = [];
      let paramIndex = 1;

      if (input.state !== undefined) {
        updates.push(`state = $${paramIndex++}`);
        params.push(input.state);
      }
      if (input.currentProblem !== undefined) {
        updates.push(`current_problem = $${paramIndex++}`);
        params.push(JSON.stringify(input.currentProblem));
      }
      if (input.hintsUsed !== undefined) {
        updates.push(`hints_used = $${paramIndex++}`);
        params.push(input.hintsUsed);
      }
      if (input.parallelExampleActive !== undefined) {
        updates.push(`parallel_example_active = $${paramIndex++}`);
        params.push(input.parallelExampleActive);
      }
      if (input.parallelProblemId !== undefined) {
        updates.push(`parallel_problem_id = $${paramIndex++}`);
        params.push(input.parallelProblemId);
      }

      if (updates.length === 0) {
        return this.getTutorSession(session, tutorSessionId);
      }

      updates.push(`updated_at = $${paramIndex++}`);
      params.push(input.now);

      params.push(tutorSessionId, session.familyId, session.childId);

      const result = await db.query<TutorSessionRow>(
        `update tutor_sessions
           set ${updates.join(', ')}
         where id = $${paramIndex++}
           and family_id = $${paramIndex++}
           and child_id = $${paramIndex}
         returning id, family_id, child_id, concept_id, homework_item_id, campaign_id,
                   state, current_problem, hints_used, parallel_example_active, parallel_problem_id,
                   created_at, updated_at`,
        params
      );

      const row = result.rows[0];
      if (!row) throw new ForbiddenError();

      logger.info({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'updateTutorSession',
        latency_ms: Date.now() - startTime,
        tutor_state: row.state,
        message: 'Tutor session updated',
      });

      return mapTutorSession(row);
    },

    async listTutorSessions(session, childId, limit = 20) {
      const requestId = generateRequestId();
      const startTime = Date.now();

      if (!isAuthorizedChildSession(session, childId)) {
        throw new ForbiddenError();
      }

      const result = await db.query<TutorSessionRow>(
        `select id, family_id, child_id, concept_id, homework_item_id, campaign_id,
                state, current_problem, hints_used, parallel_example_active, parallel_problem_id,
                created_at, updated_at
         from tutor_sessions
         where family_id = $1
           and child_id = $2
         order by created_at desc
         limit $3`,
        [session.familyId, session.childId, limit]
      );

      logger.info({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'listTutorSessions',
        latency_ms: Date.now() - startTime,
        message: 'Tutor sessions listed',
      });

      return result.rows.map(mapTutorSession);
    },
  };
}
