/**
 * Parent Child Overview — GET /api/parent/children/[childId]/overview
 * Returns dashboard overview data for a child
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
        route_or_job: 'GET /api/parent/children/[childId]/overview',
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

    const [masteryCount, economy, trophyCount] = await Promise.all([
      masteryRepository.countByChild(elevation.familyId, childId),
      economyRepository.getBalance(elevation.familyId, childId),
      trophyRepository.countByChild(elevation.familyId, childId),
    ]);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'GET /api/parent/children/[childId]/overview',
      latency_ms: Date.now() - startTime,
      message: 'Child overview loaded',
    });

    return NextResponse.json({
      masteryCount,
      pointsTotal: economy.points,
      coinsBalance: economy.coins,
      trophyCount,
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children/[childId]/overview',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load child overview',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
