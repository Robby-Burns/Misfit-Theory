/**
 * Parent Child Mastery — GET /api/parent/children/[childId]/mastery
 * Returns concept mastery heatmap data
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createMasteryRepository } from '@/lib/db/repositories/mastery';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

async function verifyParentElevation(request: Request): Promise<{ familyId: string; sessionId: string } | null> {
  const cookieHeader = request.headers.get('cookie') || '';
  const parentCookie = cookieHeader
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith('parent_session='));
  const token = parentCookie?.split('=')[1];

  if (!token) return null;

  const db = await getDb();
  const sessionRepository = createSessionRepository(db);
  const tokenHash = hashToken(token);
  const session = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());

  if (!session || session.actorRole !== 'Parent_Admin' || !session.parentElevated) {
    return null;
  }

  return { familyId: session.familyId, sessionId: session.id };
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
  canonical_key: string;
  canonical_name: string;
  subject: string;
  grade_level: string;
}

interface MisconceptionRow {
  concept_id: string;
  misconception_code: string;
  description: string;
}

interface TransferRow {
  concept_id: string;
  transfer_passed: boolean;
}

export async function GET(request: Request, { params }: { params: Promise<{ childId: string }> }) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();
  const { childId } = await params;

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: 'Child_Learner',
        child_id_hash: null,
        route_or_job: 'GET /api/parent/children/[childId]/mastery',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);
    createMasteryRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    // Get all mastery records with concept details
    const masteryResult = await db.query<MasteryRow>(
      `select cm.id, cm.family_id, cm.child_id, cm.concept_id, cm.status, cm.independent_accuracy,
              cm.hint_reliance, cm.confidence, cm.next_review_at, cm.last_evidence_at, cm.created_at, cm.updated_at,
              c.canonical_key, c.canonical_name, c.subject, c.grade_level
       from concept_mastery cm
       join concepts c on c.id = cm.concept_id
       where cm.family_id = $1 and cm.child_id = $2
       order by c.grade_level asc, c.canonical_key asc`,
      [elevation.familyId, childId],
    );

    // Get misconceptions
    const misconceptionResult = await db.query<MisconceptionRow>(
      `select concept_id, misconception_code, description
       from misconception_logs
       where family_id = $1 and child_id = $2 and active = true
       order by occurrence_count desc`,
      [elevation.familyId, childId],
    );

    // Get transfer check status from mastery evidence
    const transferResult = await db.query<TransferRow>(
      `select concept_id, max(transfer_check_passed) as transfer_passed
       from mastery_evidence
       where family_id = $1 and child_id = $2 and transfer_check_passed is not null
       group by concept_id`,
      [elevation.familyId, childId],
    );

    const transferMap = new Map(transferResult.rows.map(r => [r.concept_id, r.transfer_passed]));
    const misconceptionMap = new Map<string, string[]>();
    misconceptionResult.rows.forEach(r => {
      if (!misconceptionMap.has(r.concept_id)) misconceptionMap.set(r.concept_id, []);
      misconceptionMap.get(r.concept_id)!.push(r.description || r.misconception_code);
    });

    const concepts = masteryResult.rows.map(row => ({
      id: row.id,
      canonicalKey: row.canonical_key,
      canonicalName: row.canonical_name,
      subject: row.subject,
      gradeLevel: row.grade_level,
      status: row.status as 'unseen' | 'developing' | 'proficient' | 'mastered' | 'maintenance' | 'needs_review',
      independentAccuracy: row.independent_accuracy,
      hintReliance: row.hint_reliance,
      confidence: row.confidence,
      lastEvidenceAt: row.last_evidence_at?.toString() ?? null,
      transferCheckPassed: transferMap.get(row.concept_id) ?? null,
      activeMisconceptions: misconceptionMap.get(row.concept_id) ?? [],
    }));

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'GET /api/parent/children/[childId]/mastery',
      latency_ms: Date.now() - startTime,
      message: 'Child mastery loaded',
    });

    return NextResponse.json({ concepts });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children/[childId]/mastery',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load child mastery',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
