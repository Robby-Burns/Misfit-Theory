/**
 * GET /api/economy/shop
 * Returns unlockable items with prices (themes and audio only, no real-world coupons)
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createEconomyLedger } from '@/lib/economy/ledger';
import { createTrophyRepository } from '@/lib/db/repositories/trophies';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';
import type { ShopItem } from '@/components/economy/Shop';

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

// Shop item definitions (themes and audio only - no real-world coupons per NG-05)
const SHOP_ITEMS: Omit<ShopItem, 'owned'>[] = [
  // Themes
  {
    id: 'theme_space',
    key: 'theme_space',
    name: 'Space Theme',
    description: 'Dark space background with twinkling stars',
    price: 50,
    category: 'theme',
    preview: '🌌',
  },
  {
    id: 'theme_forest',
    key: 'theme_forest',
    name: 'Forest Theme',
    description: 'Peaceful green forest atmosphere',
    price: 75,
    category: 'theme',
    preview: '🌲',
  },
  {
    id: 'theme_ocean',
    key: 'theme_ocean',
    name: 'Ocean Theme',
    description: 'Calming blue waves and marine life',
    price: 100,
    category: 'theme',
    preview: '🌊',
  },
  {
    id: 'theme_sunset',
    key: 'theme_sunset',
    name: 'Sunset Theme',
    description: 'Warm orange and pink gradient skies',
    price: 125,
    category: 'theme',
    preview: '🌅',
  },
  {
    id: 'theme_cyber',
    key: 'theme_cyber',
    name: 'Cyberpunk Theme',
    description: 'Neon lights and futuristic vibes',
    price: 150,
    category: 'theme',
    preview: '🌃',
  },
  // Audio packs
  {
    id: 'audio_chill',
    key: 'audio_chill',
    name: 'Chill Beats',
    description: 'Relaxing lo-fi music for focus',
    price: 30,
    category: 'audio',
    preview: '🎵',
  },
  {
    id: 'audio_nature',
    key: 'audio_nature',
    name: 'Nature Sounds',
    description: 'Rain, birds, and forest ambience',
    price: 40,
    category: 'audio',
    preview: '🌿',
  },
  {
    id: 'audio_synthwave',
    key: 'audio_synthwave',
    name: 'Synthwave',
    description: 'Retro 80s electronic beats',
    price: 60,
    category: 'audio',
    preview: '🎹',
  },
  {
    id: 'audio_piano',
    key: 'audio_piano',
    name: 'Piano Melodies',
    description: 'Soft piano for deep concentration',
    price: 50,
    category: 'audio',
    preview: '🎼',
  },
];

export async function GET(request: Request) {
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
        route_or_job: 'GET /api/economy/shop',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const ledger = createEconomyLedger(db);
    const trophyRepo = createTrophyRepository(db);

    // Get current coins balance
    const balance = await ledger.getBalance(session.familyId, session.childId);

    // Get owned items from trophy artifacts (using artifact_key as item key)
    const trophies = await trophyRepo.getByChild(session.familyId, session.childId);
    const ownedKeys = new Set(trophies.map(t => t.artifactKey));

    // Build shop items with owned status
    const items: ShopItem[] = SHOP_ITEMS.map(item => ({
      ...item,
      owned: ownedKeys.has(item.key),
    }));

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'GET /api/economy/shop',
      latency_ms: Date.now() - startTime,
      message: 'Shop items retrieved',
    });

    return NextResponse.json({
      items,
      coins: balance.coins,
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/economy/shop',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to retrieve shop items',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
