/**
 * POST /api/economy/award
 * Awards Coins with idempotency_key, enforces caps
 * Called by Mastery Engine on mastery evidence
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createEconomyLedger } from '@/lib/economy/ledger';
import { createHash } from 'node:crypto';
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

const AwardRequestSchema = z.object({
  amount: z.number().int().nonnegative('Amount must be non-negative'),
  reason: z.string().min(1, 'Reason required'),
  idempotencyKey: z.string().min(1, 'Idempotency key required'),
  isCorrect: z.boolean().optional(),
  isBelowGrade: z.boolean().optional(),
  currency: z.enum(['coins', 'points']).default('coins'),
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
        route_or_job: 'POST /api/economy/award',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parseResult = AwardRequestSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const { amount, reason, idempotencyKey, isCorrect, isBelowGrade, currency } = parseResult.data;
    const now = new Date();

    const db = await getDb();
    const ledger = createEconomyLedger(db);

    let newBalance: number;
    if (currency === 'points') {
      newBalance = await ledger.awardPoints({
        familyId: session.familyId,
        childId: session.childId,
        amount,
        reason,
        idempotencyKey,
        now,
      });
    } else {
      newBalance = await ledger.awardCoins({
        familyId: session.familyId,
        childId: session.childId,
        amount,
        reason,
        idempotencyKey,
        now,
        isCorrect,
        isBelowGrade,
      });
    }

    // Telemetry: coins_awarded event
    await db.query(
      `insert into telemetry_events (family_id, child_id, event_name, request_id, event_payload)
       values ($1, $2, $3, $4, $5)`,
      [
        session.familyId,
        session.childId,
        'coins_awarded',
        requestId,
        JSON.stringify({
          amount,
          reason,
          currency,
          newBalance,
          isCorrect,
          isBelowGrade,
        }),
      ]
    );

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'POST /api/economy/award',
      latency_ms: Date.now() - startTime,
      message: 'Economy award processed',
    });

    return NextResponse.json({
      success: true,
      currency,
      newBalance,
      amountAwarded: amount,
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/economy/award',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to process award',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
