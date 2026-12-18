/**
 * POST /api/economy/purchase
 * Deducts Coins, unlocks item, writes ledger entry
 * Idempotent via idempotency_key
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createEconomyLedger } from '@/lib/economy/ledger';
import { createTrophyRepository } from '@/lib/db/repositories/trophies';
import { createHash, randomUUID } from 'node:crypto';
import { logger } from '@/lib/logger';
import { z } from 'zod';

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

// Valid shop item keys (must match SHOP_ITEMS in shop/route.ts)
const VALID_ITEM_KEYS = new Set([
  'theme_space',
  'theme_forest',
  'theme_ocean',
  'theme_sunset',
  'theme_cyber',
  'audio_chill',
  'audio_nature',
  'audio_synthwave',
  'audio_piano',
]);

const PurchaseRequestSchema = z.object({
  itemKey: z.string().refine(key => VALID_ITEM_KEYS.has(key), {
    message: 'Invalid item key',
  }),
  idempotencyKey: z.string().min(1, 'Idempotency key required'),
});

export async function POST(request: Request) {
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
        route_or_job: 'POST /api/economy/purchase',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parseResult = PurchaseRequestSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const { itemKey, idempotencyKey } = parseResult.data;
    const now = new Date();

    const db = await getDb();
    const ledger = createEconomyLedger(db);
    const trophyRepo = createTrophyRepository(db);

    // Get item price
    const itemPrices: Record<string, number> = {
      theme_space: 50,
      theme_forest: 75,
      theme_ocean: 100,
      theme_sunset: 125,
      theme_cyber: 150,
      audio_chill: 30,
      audio_nature: 40,
      audio_synthwave: 60,
      audio_piano: 50,
    };

    const price = itemPrices[itemKey];
    if (!price) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    // Check if already owned
    const trophies = await trophyRepo.getByChild(session.familyId, session.childId);
    const ownedKeys = new Set(trophies.map(t => t.artifactKey));
    if (ownedKeys.has(itemKey)) {
      return NextResponse.json({ error: 'Item already owned' }, { status: 400 });
    }

    // Attempt to spend coins (idempotent, validates balance)
    const newCoinsBalance = await ledger.spendCoins({
      familyId: session.familyId,
      childId: session.childId,
      amount: price,
      reason: `shop_purchase:${itemKey}`,
      idempotencyKey,
      now,
    });

    // Award trophy/artifact for the purchase (permanent unlock)
    const trophyId = randomUUID();
    await db.query(
      `insert into trophy_artifacts (id, family_id, child_id, artifact_key, title, earned_at, metadata)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (family_id, child_id, artifact_key) do nothing`,
      [
        trophyId,
        session.familyId,
        session.childId,
        itemKey,
        itemKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        now,
        JSON.stringify({ purchasedAt: now.toISOString(), price }),
      ]
    );

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'POST /api/economy/purchase',
      latency_ms: Date.now() - startTime,
      message: 'Shop purchase completed',
    });

    return NextResponse.json({
      success: true,
      itemKey,
      coins: newCoinsBalance,
      message: `Unlocked ${itemKey.replace(/_/g, ' ')}!`,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Insufficient coins') {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'POST /api/economy/purchase',
        latency_ms: Date.now() - startTime,
        error_class: 'insufficient_coins',
        message: 'Insufficient coins for purchase',
      });
      return NextResponse.json({ error: 'Insufficient coins' }, { status: 400 });
    }

    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/economy/purchase',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to process purchase',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
