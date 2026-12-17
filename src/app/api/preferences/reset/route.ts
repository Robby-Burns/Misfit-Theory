/**
 * Preferences API — POST /api/preferences/reset
 * Restores grade-appropriate preset
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { logger } from '@/lib/logger';
import { createHash } from 'node:crypto';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

const GRADE_PRESET_MAP: Record<string, string> = {
  K: 'explorer',
  1: 'explorer',
  2: 'explorer',
  3: 'explorer',
  4: 'adventurer',
  5: 'adventurer',
  6: 'challenger',
  7: 'challenger',
  8: 'challenger',
  9: 'studio',
  10: 'studio',
  11: 'studio',
  12: 'studio',
};

const PRESET_DEFAULTS: Record<string, Record<string, unknown>> = {
  explorer: { preset: 'explorer', mode: 'light', accent: '#0D6E6E', density: 'spacious', emblem: 'crown', texture: 'clean', fontScale: 100, spacing: 'standard', reducedMotion: false, soundEffects: false, inputModality: 'keyboard' },
  adventurer: { preset: 'adventurer', mode: 'light', accent: '#3730A3', density: 'balanced', emblem: 'bolt', texture: 'clean', fontScale: 100, spacing: 'standard', reducedMotion: false, soundEffects: false, inputModality: 'keyboard' },
  challenger: { preset: 'challenger', mode: 'dark', accent: '#FF5A5A', density: 'balanced', emblem: 'x', texture: 'paper-grain', fontScale: 100, spacing: 'standard', reducedMotion: false, soundEffects: false, inputModality: 'keyboard' },
  studio: { preset: 'studio', mode: 'dark', accent: '#FF5A5A', density: 'compact', emblem: 'forward', texture: 'clean', fontScale: 100, spacing: 'standard', reducedMotion: false, soundEffects: false, inputModality: 'keyboard' },
};

export async function POST(request: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const sessionCookie = cookieHeader
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith('child_session='));
    const token = sessionCookie?.split('=')[1];

    if (!token) {
      return NextResponse.json(
        { error: 'Child session required' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const grade = body.grade ?? 'K';
    const preset = body.preset ?? GRADE_PRESET_MAP[grade] ?? 'explorer';

    const db = await getDb();
    const sessionRepository = createSessionRepository(db);
    const childProfileRepository = createChildProfileRepository(db);

    const tokenHash = hashToken(token);
    const session = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());

    if (!session || session.actorRole !== 'Child_Learner' || !session.childId) {
      return NextResponse.json(
        { error: 'Invalid child session' },
        { status: 401 }
      );
    }

    const child = await childProfileRepository.findById(session.familyId, session.childId);
    if (!child) {
      return NextResponse.json(
        { error: 'Child profile not found' },
        { status: 404 }
      );
    }

    const defaults = PRESET_DEFAULTS[preset] ?? PRESET_DEFAULTS.explorer;
    const resetPrefs = { ...defaults, updatedAt: new Date().toISOString() };

    await childProfileRepository.update({
      id: session.childId,
      familyId: session.familyId,
      preferences: resetPrefs,
      now: new Date(),
    });

    await db.query(
      `insert into telemetry_events (family_id, child_id, event_name, request_id, event_payload, created_at)
       values ($1, $2, 'preset_reset', $3, $4, $5)`,
      [session.familyId, session.childId, requestId, JSON.stringify({ grade, preset }), new Date()],
    );

    logger.audit({
      family_id: session.familyId,
      child_id: session.childId,
      actor_role: 'Child_Learner',
      action: 'preferences_reset',
      entity_type: 'child_profile',
      entity_id: session.childId,
      metadata: { request_id: requestId, grade, preset },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: 'Child_Learner',
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'POST /api/preferences/reset',
      latency_ms: Date.now() - startTime,
      message: 'Preferences reset to grade default',
    });

    return NextResponse.json({ success: true, preferences: resetPrefs });

  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/preferences/reset',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to reset preferences',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
