/**
 * GET /api/economy/balance
 * Returns Points/Coins balance for the current child
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createEconomyLedger } from '@/lib/economy/ledger';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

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
        route_or_job: 'GET /api/economy/balance',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const ledger = createEconomyLedger(db);
    const balance = await ledger.getBalance(session.familyId, session.childId);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'GET /api/economy/balance',
      latency_ms: Date.now() - startTime,
      message: 'Economy balance retrieved',
    });

    return NextResponse.json({
      points: balance.points,
      coins: balance.coins,
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/economy/balance',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to retrieve economy balance',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
