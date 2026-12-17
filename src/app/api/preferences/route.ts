/**
 * Preferences API — GET /api/preferences, PUT /api/preferences
 * GET: Returns validated preferences + reverted_from_corrupt + preserved data summary
 * PUT: Persists changes, emits preset_customized telemetry
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { logger } from '@/lib/logger';
import { createHash } from 'node:crypto';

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

const DEFAULT_PREFERENCES = {
  preset: 'explorer',
  mode: 'light',
  accent: '#0D6E6E',
  density: 'spacious',
  emblem: 'crown',
  texture: 'clean',
  fontScale: 100,
  spacing: 'standard',
  reducedMotion: false,
  soundEffects: false,
  inputModality: 'keyboard',
  updatedAt: new Date().toISOString(),
  version: 1,
};

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function safeParsePreferences(json: string): { prefs: Record<string, unknown> | null; corrupted: boolean } {
  try {
    const parsed = JSON.parse(json);
    if (
      typeof parsed.preset === 'string' &&
      ['explorer', 'adventurer', 'challenger', 'studio'].includes(parsed.preset) &&
      typeof parsed.mode === 'string' &&
      ['light', 'dark'].includes(parsed.mode) &&
      typeof parsed.density === 'string' &&
      ['spacious', 'balanced', 'compact'].includes(parsed.density) &&
      typeof parsed.emblem === 'string' &&
      ['crown', 'bolt', 'x', 'forward', 'ring'].includes(parsed.emblem) &&
      typeof parsed.texture === 'string' &&
      ['clean', 'paper-grain'].includes(parsed.texture) &&
      typeof parsed.fontScale === 'number' &&
      [100, 112, 125, 140].includes(parsed.fontScale) &&
      typeof parsed.spacing === 'string' &&
      ['standard', 'relaxed', 'extra'].includes(parsed.spacing) &&
      typeof parsed.reducedMotion === 'boolean' &&
      typeof parsed.soundEffects === 'boolean' &&
      typeof parsed.inputModality === 'string' &&
      ['keyboard', 'touch', 'voice'].includes(parsed.inputModality)
    ) {
      const accent = typeof parsed.accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(parsed.accent)
        ? parsed.accent
        : DEFAULT_PREFERENCES.accent;

      return {
        prefs: {
          ...DEFAULT_PREFERENCES,
          ...parsed,
          accent,
          updatedAt: parsed.updatedAt ?? new Date().toISOString(),
          version: parsed.version ?? 1,
        },
        corrupted: false,
      };
    }
    return { prefs: null, corrupted: true };
  } catch {
    return { prefs: null, corrupted: true };
  }
}

export async function GET(request: Request) {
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

    const currentPrefs = child.preferences as Record<string, unknown>;
    const { prefs, corrupted } = safeParsePreferences(JSON.stringify(currentPrefs as Record<string, unknown>));

    let finalPrefs = prefs;
    let revertedFromCorrupt = corrupted;

    if (corrupted || !prefs) {
      const gradePreset = GRADE_PRESET_MAP[child.gradeLevel] ?? 'explorer';
      finalPrefs = { ...DEFAULT_PREFERENCES, preset: gradePreset, density: (gradePreset === 'explorer' ? 'spacious' : 'balanced') };
      revertedFromCorrupt = true;
    }

    // Fetch preserved data counts
    const [masteryResult, trophiesResult] = await Promise.all([
      db.query(`select count(*) as count from concept_mastery where family_id = $1 and child_id = $2 and status != 'unseen'`, [session.familyId, session.childId]),
      db.query(`select count(*) as count from trophy_artifacts where family_id = $1 and child_id = $2`, [session.familyId, session.childId]),
    ]);

    const masteryCount = parseInt(String(masteryResult.rows[0]?.count ?? '0'), 10);
    const trophyCount = parseInt(String(trophiesResult.rows[0]?.count ?? '0'), 10);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: 'Child_Learner',
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'GET /api/preferences',
      latency_ms: Date.now() - startTime,
      message: 'Preferences loaded',
    });

    return NextResponse.json({
      preferences: finalPrefs,
      reverted_from_corrupt: revertedFromCorrupt,
      preserved_data_summary: {
        masteryCount,
        pointsTotal: child.pointsTotal,
        coinsBalance: child.coinsBalance,
        trophyCount,
      },
    });

  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/preferences',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load preferences',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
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

    const body = await request.json();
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

    const currentPrefs = child.preferences as Record<string, unknown>;
    const changedLayers: string[] = [];
    const layerMap: Record<string, string> = {
      preset: 'preset',
      mode: 'theme_colors',
      accent: 'theme_colors',
      density: 'layout_density',
      emblem: 'engagement_style',
      texture: 'engagement_style',
      fontScale: 'accessibility',
      spacing: 'accessibility',
      reducedMotion: 'accessibility',
      soundEffects: 'accessibility',
      inputModality: 'input_modality',
    };

    for (const [key, layer] of Object.entries(layerMap)) {
      if (body[key] !== undefined && body[key] !== currentPrefs[key]) {
        if (!changedLayers.includes(layer)) changedLayers.push(layer);
      }
    }

    const updatedPrefs = { ...currentPrefs, ...body, updatedAt: new Date().toISOString() };
    await childProfileRepository.update({
      id: session.childId,
      familyId: session.familyId,
      preferences: updatedPrefs,
      now: new Date(),
    });

    if (changedLayers.length > 0) {
      await db.query(
        `insert into telemetry_events (family_id, child_id, event_name, request_id, event_payload, created_at)
         values ($1, $2, 'preset_customized', $3, $4, $5)`,
        [session.familyId, session.childId, requestId, JSON.stringify({ preset: body.preset ?? currentPrefs.preset, changed_layers: changedLayers }), new Date()],
      );

      logger.audit({
        family_id: session.familyId,
        child_id: session.childId,
        actor_role: 'Child_Learner',
        action: 'preferences_updated',
        entity_type: 'child_profile',
        entity_id: session.childId,
        metadata: { request_id: requestId, changed_layers: changedLayers },
      });
    }

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: 'Child_Learner',
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'PUT /api/preferences',
      latency_ms: Date.now() - startTime,
      message: 'Preferences updated',
    });

    return NextResponse.json({ success: true, preferences: updatedPrefs });

  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'PUT /api/preferences',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to update preferences',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
