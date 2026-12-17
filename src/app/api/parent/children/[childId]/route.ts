/**
 * Parent Child CRUD — PATCH /api/parent/children/[childId], DELETE /api/parent/children/[childId]
 * Updates or deletes child profile (COPPA-compliant delete)
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createHash, scryptSync, randomBytes } from 'node:crypto';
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

export async function PATCH(request: Request, { params }: { params: Promise<{ childId: string }> }) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();
  const { childId } = await params;

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const body = await request.json();
    const { displayName, gradeLevel, defaultPreset, pin } = body as {
      displayName?: string;
      gradeLevel?: string;
      defaultPreset?: string;
      pin?: string;
    };

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    // Hash new PIN if provided
    let pinHash: string | undefined;
    if (pin) {
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        return NextResponse.json({ error: 'PIN must be 4 digits' }, { status: 400 });
      }
      const salt = randomBytes(16).toString('hex');
      const digest = scryptSync(pin, salt, 32).toString('hex');
      pinHash = `scrypt:${salt}:${digest}`;
    }

    await childProfileRepository.update({
      id: childId,
      familyId: elevation.familyId,
      displayName: displayName?.trim(),
      gradeLevel,
      defaultPreset,
      pinHash,
      now: new Date(),
    });

    logger.audit({
      family_id: elevation.familyId,
      child_id: childId,
      actor_role: 'Parent_Admin',
      action: 'child_profile_updated',
      entity_type: 'child_profile',
      entity_id: childId,
      metadata: { request_id: requestId, updatedFields: Object.keys(body) },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'PATCH /api/parent/children/[childId]',
      latency_ms: Date.now() - startTime,
      message: 'Child profile updated',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'PATCH /api/parent/children/[childId]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to update child',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ childId: string }> }) {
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
        route_or_job: 'DELETE /api/parent/children/[childId]',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { confirmName } = body as { confirmName?: string };

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    if (!confirmName || confirmName !== child.displayName) {
      return NextResponse.json({ error: 'Confirmation name must match exactly' }, { status: 400 });
    }

    const now = new Date();

    // Delete all child data (cascade via foreign keys or manual cleanup)
    await db.query(`delete from child_profiles where id = $1 and family_id = $2`, [childId, elevation.familyId]);

    // Log audit before deletion
    await db.query(
      `insert into audit_logs (family_id, child_id, actor_role, action, entity_type, entity_id, metadata, created_at)
       values ($1, $2, 'Parent_Admin', 'coppa_delete', 'child_profile', $3, $4, $5)`,
      [elevation.familyId, childId, childId, JSON.stringify({ request_id: requestId, displayName: child.displayName }), now],
    );

    logger.audit({
      family_id: elevation.familyId,
      child_id: childId,
      actor_role: 'Parent_Admin',
      action: 'coppa_delete',
      entity_type: 'child_profile',
      entity_id: childId,
      metadata: { request_id: requestId, displayName: child.displayName },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'DELETE /api/parent/children/[childId]',
      latency_ms: Date.now() - startTime,
      message: 'Child profile deleted (COPPA)',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'DELETE /api/parent/children/[childId]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to delete child',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
