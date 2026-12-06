import { isSessionIdentity } from '../../auth/session-context';
import type { QueryClient } from '../query-client';

export interface AssignmentSessionScope {
  familyId: string;
  childId: string | null;
  actorRole: 'Parent_Admin' | 'Child_Learner';
}

export interface AssignmentRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string | null;
  campaignId: string | null;
  title: string;
  status: string;
  assignedAt: Date;
  completedAt: Date | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssignmentRepository {
  getForChild(
    session: unknown,
    requestedChildId: string,
    assignmentId: string
  ): Promise<AssignmentRecord>;
  listForChild(session: unknown, requestedChildId: string): Promise<AssignmentRecord[]>;
  updateStatus(
    session: unknown,
    requestedChildId: string,
    assignmentId: string,
    status: string
  ): Promise<AssignmentRecord>;
}

interface AssignmentRow {
  id: string;
  family_id: string;
  child_id: string;
  concept_id: string | null;
  campaign_id: string | null;
  title: string;
  status: string;
  assigned_at: Date | string;
  completed_at: Date | string | null;
  archived_at: Date | string | null;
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

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function toNullableDate(value: Date | string | null): Date | null {
  return value ? toDate(value) : null;
}

function mapAssignment(row: AssignmentRow): AssignmentRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    childId: row.child_id,
    conceptId: row.concept_id,
    campaignId: row.campaign_id,
    title: row.title,
    status: row.status,
    assignedAt: toDate(row.assigned_at),
    completedAt: toNullableDate(row.completed_at),
    archivedAt: toNullableDate(row.archived_at),
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function isAuthorizedChildSession(
  session: unknown,
  requestedChildId: string
): session is AssignmentSessionScope & { childId: string } {
  return (
    isSessionIdentity(session) &&
    session.actorRole === 'Child_Learner' &&
    typeof session.childId === 'string' &&
    session.childId.length > 0 &&
    session.childId === requestedChildId
  );
}

export function createAssignmentRepository(db: QueryClient): AssignmentRepository {
  return {
    async getForChild(session, requestedChildId, assignmentId) {
      if (!isAuthorizedChildSession(session, requestedChildId)) {
        throw new ForbiddenError();
      }

      const result = await db.query<AssignmentRow>(
        `select id, family_id, child_id, concept_id, campaign_id, title, status,
                assigned_at, completed_at, archived_at, created_at, updated_at
         from assignments
         where id = $1
           and family_id = $2
           and child_id = $3
           and archived_at is null
         limit 1`,
        [assignmentId, session.familyId, session.childId]
      );

      const row = result.rows[0];
      if (!row) {
        throw new ForbiddenError();
      }

      return mapAssignment(row);
    },

    async listForChild(session, requestedChildId) {
      if (!isAuthorizedChildSession(session, requestedChildId)) {
        throw new ForbiddenError();
      }

      const result = await db.query<AssignmentRow>(
        `select id, family_id, child_id, concept_id, campaign_id, title, status,
                assigned_at, completed_at, archived_at, created_at, updated_at
         from assignments
         where family_id = $1
           and child_id = $2
           and archived_at is null
         order by assigned_at asc, id asc`,
        [session.familyId, session.childId]
      );

      return result.rows.map(mapAssignment);
    },

    async updateStatus(session, requestedChildId, assignmentId, status) {
      if (!isAuthorizedChildSession(session, requestedChildId)) {
        throw new ForbiddenError();
      }

      const result = await db.query<AssignmentRow>(
        `update assignments
         set status = $4, updated_at = now()
         where id = $1
           and family_id = $2
           and child_id = $3
           and archived_at is null
         returning id, family_id, child_id, concept_id, campaign_id, title, status,
                   assigned_at, completed_at, archived_at, created_at, updated_at`,
        [assignmentId, session.familyId, session.childId, status]
      );

      const row = result.rows[0];
      if (!row) {
        throw new ForbiddenError();
      }

      return mapAssignment(row);
    },
  };
}
