/**
 * Parent Retention Settings — GET /api/parent/settings/retention, PATCH /api/parent/settings/retention
 * Manages worksheet photo retention configuration
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createFamilyRepository } from '@/lib/db/repositories/families';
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

export async function GET(request: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: 'Child_Learner',
        child_id_hash: null,
        route_or_job: 'GET /api/parent/settings/retention',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const familyRepository = createFamilyRepository(db);

    const family = await familyRepository.findById(elevation.familyId);
    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 });
    }

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: null,
      route_or_job: 'GET /api/parent/settings/retention',
      latency_ms: Date.now() - startTime,
      message: 'Retention settings loaded',
    });

    return NextResponse.json({
      settings: {
        retentionDays: family.retentionDays,
      },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/settings/retention',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load retention settings',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const body = await request.json();
    const { retentionDays } = body as { retentionDays?: number };

    if (!retentionDays || retentionDays < 1 || retentionDays > 365) {
      return NextResponse.json({ error: 'Retention days must be between 1 and 365' }, { status: 400 });
    }

    const db = await getDb();
    const familyRepository = createFamilyRepository(db);

    const family = await familyRepository.findById(elevation.familyId);
    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 });
    }

    await db.query(
      `update families set retention_days = $1, updated_at = $2 where id = $3`,
      [retentionDays, new Date(), elevation.familyId],
    );

    logger.audit({
      family_id: elevation.familyId,
      child_id: null,
      actor_role: 'Parent_Admin',
      action: 'retention_updated',
      entity_type: 'family',
      entity_id: elevation.familyId,
      metadata: { request_id: requestId, retentionDays },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: null,
      route_or_job: 'PATCH /api/parent/settings/retention',
      latency_ms: Date.now() - startTime,
      message: 'Retention settings updated',
    });

    return NextResponse.json({
      success: true,
      settings: { retentionDays },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'PATCH /api/parent/settings/retention',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to update retention settings',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
