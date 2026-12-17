/**
 * GET /api/mastery/due
 * Returns due concepts (next_review_at <= now(), status != unseen) grouped by subject
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

async function getChildSession(request: Request) {
  const cookieHeader = request.headers.get('cookie') || '';
  const childCookie = cookieHeader
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith('child_session='));
  const token = childCookie?.split('=')[1];

  if (!token) return null;

  const db = await getDb();
  const sessionRepository = createSessionRepository(db);
  const tokenHash = hashToken(token);
  const sessionRecord = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());
  
  if (!sessionRecord || sessionRecord.actorRole !== 'Child_Learner' || !sessionRecord.childId) {
    return null;
  }

  return {
    sessionId: sessionRecord.id,
    familyId: sessionRecord.familyId,
    childId: sessionRecord.childId,
    actorRole: sessionRecord.actorRole as 'Child_Learner',
  };
}

interface DueConceptRow {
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
  canonical_key: string;
  canonical_name: string;
  subject: string;
  grade_level: string;
}

interface DueConcept {
  id: string;
  conceptId: string;
  canonicalKey: string;
  canonicalName: string;
  subject: string;
  gradeLevel: string;
  status: 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review';
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
  nextReviewAt: string | null;
  lastEvidenceAt: string | null;
  isOverdue: boolean;
}

export async function GET(request: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  try {
    const session = await getChildSession(request);
    if (!session) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'GET /api/mastery/due',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const now = new Date();

    // Get due concepts: next_review_at <= now AND status != 'unseen'
    const result = await db.query<DueConceptRow>(
      `select cm.id, cm.family_id, cm.child_id, cm.concept_id, cm.status, cm.independent_accuracy,
              cm.hint_reliance, cm.confidence, cm.next_review_at, cm.last_evidence_at, cm.created_at, cm.updated_at,
              c.canonical_key, c.canonical_name, c.subject, c.grade_level
       from concept_mastery cm
       join concepts c on c.id = cm.concept_id
       where cm.family_id = $1 and cm.child_id = $2
         and cm.next_review_at <= $3
         and cm.status != 'unseen'
       order by cm.next_review_at asc, c.subject asc, c.canonical_key asc`,
      [session.familyId, session.childId, now]
    );

    // Group by subject
    const grouped: Record<string, DueConcept[]> = {};
    for (const row of result.rows) {
      const subject = row.subject || 'General';
      if (!grouped[subject]) {
        grouped[subject] = [];
      }
      grouped[subject].push({
        id: row.id,
        conceptId: row.concept_id,
        canonicalKey: row.canonical_key,
        canonicalName: row.canonical_name,
        subject: row.subject,
        gradeLevel: row.grade_level,
        status: row.status as 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review',
        independentAccuracy: row.independent_accuracy,
        hintReliance: row.hint_reliance,
        confidence: row.confidence,
        nextReviewAt: row.next_review_at?.toString() ?? null,
        lastEvidenceAt: row.last_evidence_at?.toString() ?? null,
        isOverdue: row.next_review_at ? new Date(row.next_review_at) < now : false,
      });
    }

    // Sort subjects alphabetically
    const sortedGrouped: Record<string, DueConcept[]> = {};
    Object.keys(grouped).sort().forEach(key => {
      sortedGrouped[key] = grouped[key];
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'GET /api/mastery/due',
      latency_ms: Date.now() - startTime,
      message: 'Due concepts loaded',
    });

    return NextResponse.json({ concepts: sortedGrouped });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/mastery/due',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load due concepts',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
