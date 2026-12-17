/**
 * Parent Children API — GET /api/parent/children
 * Lists child profiles for selector
 * POST /api/parent/children — Creates new child profile
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { logger } from '@/lib/logger';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function hashPin(pin: string): string {
  const salt = randomBytes(16).toString('hex');
  const digest = scryptSync(pin, salt, 32).toString('hex');
  return `scrypt:${salt}:${digest}`;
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
        route_or_job: 'GET /api/parent/children',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const children = await childProfileRepository.findByFamily(elevation.familyId);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children',
      latency_ms: Date.now() - startTime,
      message: 'Children listed',
    });

    return NextResponse.json({
      children: children.map(c => ({
        id: c.id,
        displayName: c.displayName,
        gradeLevel: c.gradeLevel,
        defaultPreset: c.defaultPreset,
      })),
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to list children',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const body = await request.json();
    const { displayName, gradeLevel, pin } = body as { displayName?: string; gradeLevel?: string; pin?: string };

    if (!displayName?.trim() || !gradeLevel || !pin) {
      return NextResponse.json({ error: 'Display name, grade level, and PIN are required' }, { status: 400 });
    }

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return NextResponse.json({ error: 'PIN must be 4 digits' }, { status: 400 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const pinHash = hashPin(pin);
    const defaultPreset = gradeLevel === 'K' ? 'explorer' :
                          gradeLevel === '1' ? 'explorer' :
                          gradeLevel === '2' ? 'explorer' :
                          gradeLevel === '3' ? 'explorer' :
                          gradeLevel === '4' ? 'adventurer' :
                          gradeLevel === '5' ? 'adventurer' :
                          gradeLevel === '6' ? 'challenger' :
                          gradeLevel === '7' ? 'challenger' :
                          gradeLevel === '8' ? 'challenger' :
                          gradeLevel === '9' ? 'studio' :
                          gradeLevel === '10' ? 'studio' :
                          gradeLevel === '11' ? 'studio' : 'studio';

    const child = await childProfileRepository.create({
      familyId: elevation.familyId,
      displayName: displayName.trim(),
      gradeLevel,
      defaultPreset,
      pinHash,
      now: new Date(),
    });

    logger.audit({
      family_id: elevation.familyId,
      child_id: child.id,
      actor_role: 'Parent_Admin',
      action: 'child_profile_created',
      entity_type: 'child_profile',
      entity_id: child.id,
      metadata: { request_id: requestId },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(child.id).slice(0, 8),
      route_or_job: 'POST /api/parent/children',
      latency_ms: Date.now() - startTime,
      message: 'Child profile created',
    });

    return NextResponse.json({
      child: {
        id: child.id,
        displayName: child.displayName,
        gradeLevel: child.gradeLevel,
        defaultPreset: child.defaultPreset,
      },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/parent/children',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to create child',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
