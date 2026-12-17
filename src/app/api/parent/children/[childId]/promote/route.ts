/**
 * Parent Child Promote — POST /api/parent/children/[childId]/promote
 * Promotes child to next grade level, archives old assignments
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

const GRADE_LEVELS = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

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

export async function POST(request: Request, { params }: { params: Promise<{ childId: string }> }) {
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
        route_or_job: 'POST /api/parent/children/[childId]/promote',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    const currentGradeIndex = GRADE_LEVELS.indexOf(child.gradeLevel);
    if (currentGradeIndex === -1 || currentGradeIndex >= GRADE_LEVELS.length - 1) {
      return NextResponse.json({ error: 'Already at maximum grade level' }, { status: 400 });
    }

    const nextGrade = GRADE_LEVELS[currentGradeIndex + 1];
    const nextPreset = nextGrade === 'K' ? 'explorer' :
                       nextGrade <= '3' ? 'explorer' :
                       nextGrade <= '5' ? 'adventurer' :
                       nextGrade <= '8' ? 'challenger' : 'studio';

    const now = new Date();

    // Archive completed assignments
    await db.query(
      `update assignments
       set archived_at = $1, updated_at = $1
       where family_id = $2 and child_id = $3 and status = 'completed' and archived_at is null`,
      [now, elevation.familyId, childId],
    );

    // Update child profile grade and preset
    await childProfileRepository.update({
      id: childId,
      familyId: elevation.familyId,
      gradeLevel: nextGrade,
      defaultPreset: nextPreset,
      now,
    });

    // Log audit
    await db.query(
      `insert into audit_logs (family_id, child_id, actor_role, action, entity_type, entity_id, metadata, created_at)
       values ($1, $2, 'Parent_Admin', 'grade_promotion_archive', 'child_profile', $3, $4, $5)`,
      [elevation.familyId, childId, childId, JSON.stringify({ fromGrade: child.gradeLevel, toGrade: nextGrade, fromPreset: child.defaultPreset, toPreset: nextPreset }), now],
    );

    logger.audit({
      family_id: elevation.familyId,
      child_id: childId,
      actor_role: 'Parent_Admin',
      action: 'grade_promotion_archive',
      entity_type: 'child_profile',
      entity_id: childId,
      metadata: { request_id: requestId, fromGrade: child.gradeLevel, toGrade: nextGrade },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'POST /api/parent/children/[childId]/promote',
      latency_ms: Date.now() - startTime,
      message: 'Child promoted',
    });

    return NextResponse.json({
      success: true,
      newGrade: nextGrade,
      nextPreset,
      message: `Promoted to ${nextGrade} Grade — mastery, Points, Coins, and trophies preserved`,
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/parent/children/[childId]/promote',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to promote child',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
