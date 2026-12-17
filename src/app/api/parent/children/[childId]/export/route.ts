/**
 * Parent Child Export — POST /api/parent/children/[childId]/export
 * COPPA-compliant data export
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createMasteryRepository } from '@/lib/db/repositories/mastery';
import { createEconomyRepository } from '@/lib/db/repositories/economy';
import { createTrophyRepository } from '@/lib/db/repositories/trophies';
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
        route_or_job: 'POST /api/parent/children/[childId]/export',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);
    const masteryRepository = createMasteryRepository(db);
    const economyRepository = createEconomyRepository(db);
    const trophyRepository = createTrophyRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    // Gather all child data
    const [mastery, economy, trophies, assignments, homework, tutorSessions] = await Promise.all([
      masteryRepository.getByChild(elevation.familyId, childId),
      economyRepository.getBalance(elevation.familyId, childId),
      trophyRepository.getByChild(elevation.familyId, childId),
      db.query(`select * from assignments where family_id = $1 and child_id = $2`, [elevation.familyId, childId]),
      db.query(`select * from homework_items where family_id = $1 and child_id = $2`, [elevation.familyId, childId]),
      db.query(`select * from tutor_sessions where family_id = $1 and child_id = $2`, [elevation.familyId, childId]),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      child: {
        id: child.id,
        displayName: child.displayName,
        gradeLevel: child.gradeLevel,
        defaultPreset: child.defaultPreset,
        pointsTotal: child.pointsTotal,
        coinsBalance: child.coinsBalance,
        createdAt: child.createdAt,
      },
      mastery: mastery.map(m => ({
        conceptId: m.conceptId,
        status: m.status,
        independentAccuracy: m.independentAccuracy,
        hintReliance: m.hintReliance,
        confidence: m.confidence,
        nextReviewAt: m.nextReviewAt,
        lastEvidenceAt: m.lastEvidenceAt,
      })),
      economy: {
        points: economy.points,
        coins: economy.coins,
      },
      trophies: trophies.map(t => ({
        artifactKey: t.artifactKey,
        title: t.title,
        earnedAt: t.earnedAt,
        metadata: t.metadata,
      })),
      assignments: assignments.rows,
      homework: homework.rows,
      tutorSessions: tutorSessions.rows,
    };

    // Log audit
    await db.query(
      `insert into audit_logs (family_id, child_id, actor_role, action, entity_type, entity_id, metadata, created_at)
       values ($1, $2, 'Parent_Admin', 'coppa_export', 'child_profile', $3, $4, $5)`,
      [elevation.familyId, childId, childId, JSON.stringify({ request_id: requestId }), new Date()],
    );

    logger.audit({
      family_id: elevation.familyId,
      child_id: childId,
      actor_role: 'Parent_Admin',
      action: 'coppa_export',
      entity_type: 'child_profile',
      entity_id: childId,
      metadata: { request_id: requestId },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'POST /api/parent/children/[childId]/export',
      latency_ms: Date.now() - startTime,
      message: 'Child data exported',
    });

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="child-data-${childId}-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/parent/children/[childId]/export',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to export child data',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
