/**
 * POST /api/mastery/evidence
 * Records game activity performance evidence to Mastery Engine
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createMasteryEngine } from '@/lib/mastery/engine';
import { createTransferCheckValidator } from '@/lib/mastery/transfer-validator';
import { createMisconceptionTracker } from '@/lib/mastery/misconceptions';
import { createSpacedRepetitionScheduler } from '@/lib/mastery/spaced-repetition';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';
import type { MasteryStatus } from '@/lib/mastery/engine';
import type { RetrievalHistoryEntry } from '@/lib/mastery/spaced-repetition';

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

interface EvidenceRequestBody {
  conceptId: string;
  evidenceType: 'activity_performance' | 'transfer_check' | 'worksheet_completion' | 'assignment_completion';
  isCorrect: boolean | null;
  hintsUsed: number;
  sourceType?: string;
  sourceId?: string;
  transferCheckPassed?: boolean;
  metadata?: Record<string, unknown>;
}

interface MasteryEvidenceRow {
  is_correct: boolean | null;
  hints_used: number | null;
  metadata: Record<string, unknown> | null;
  created_at: Date | string;
}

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
        route_or_job: 'POST /api/mastery/evidence',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json() as EvidenceRequestBody;
    const {
      conceptId,
      evidenceType,
      isCorrect,
      hintsUsed,
      sourceType,
      sourceId,
      transferCheckPassed,
      metadata = {},
    } = body;

    // Validate required fields
    if (!conceptId || typeof hintsUsed !== 'number') {
      return NextResponse.json(
        { error: 'Missing required fields: conceptId, hintsUsed' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const now = new Date();

    // Create dependencies
    const masteryEngine = createMasteryEngine(db, createTransferCheckValidator(db));
    const misconceptionTracker = createMisconceptionTracker(db);
    const scheduler = createSpacedRepetitionScheduler();

    // Get current mastery record to build scheduler input
    const currentMastery = await db.query(
      `select status, independent_accuracy, hint_reliance, confidence
       from concept_mastery
       where family_id = $1 and child_id = $2 and concept_id = $3`,
      [session.familyId, session.childId, conceptId]
    );

    const currentStatus = (currentMastery.rows[0]?.status ?? 'unseen') as MasteryStatus;

    // Get retrieval history for scheduler
    const historyResult = await db.query<MasteryEvidenceRow>(
      `select is_correct, hints_used, metadata, created_at
       from mastery_evidence
       where family_id = $1 and child_id = $2 and concept_id = $3
       order by created_at asc`,
      [session.familyId, session.childId, conceptId]
    );

    const retrievalHistory: RetrievalHistoryEntry[] = historyResult.rows.map(row => ({
      timestamp: new Date(row.created_at as string | Date),
      isCorrect: Boolean(row.is_correct),
      hintsUsed: Number(row.hints_used ?? 0),
      wasDelayed: Boolean(row.metadata?.wasDelayedRetrieval),
      statusBefore: currentStatus,
      responseTimeMs: row.metadata?.responseTimeMs as number | undefined,
    }));

    // Process mastery evidence through engine
    const masteryResult = await masteryEngine.processEvidence({
      familyId: session.familyId,
      childId: session.childId,
      conceptId,
      evidenceType,
      isCorrect,
      hintsUsed,
      sourceType: sourceType ?? 'game',
      sourceId: sourceId ?? requestId,
      transferCheckPassed,
      metadata: { ...metadata, wasDelayedRetrieval: false, responseTimeMs: metadata.responseTimeMs },
      now,
    });

    // If incorrect, check for misconceptions
    if (isCorrect === false) {
      const misconceptionCode = detectMisconception(evidenceType, hintsUsed);
      if (misconceptionCode) {
        await misconceptionTracker.recordMisconception({
          familyId: session.familyId,
          childId: session.childId,
          conceptId,
          misconceptionCode,
          now,
        });
      }
    }

    // Run scheduler to get next review date
    const schedulerInput = {
      conceptId,
      currentStatus: masteryResult.newStatus,
      independentAccuracy: masteryResult.independentAccuracy,
      hintReliance: masteryResult.hintReliance,
      confidence: masteryResult.confidence,
      retrievalHistory,
      now,
    };

    const schedulerResult = await scheduler.scheduleNextReview(schedulerInput);

    // Update concept_mastery with scheduler result
    await db.query(
      `update concept_mastery
       set next_review_at = $1, updated_at = $2
       where family_id = $3 and child_id = $4 and concept_id = $5`,
      [schedulerResult.nextReviewAt, now, session.familyId, session.childId, conceptId]
    );

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashToken(session.childId).slice(0, 8),
      route_or_job: 'POST /api/mastery/evidence',
      latency_ms: Date.now() - startTime,
      message: 'Game mastery evidence recorded',
    });

    return NextResponse.json({
      mastery: {
        previousStatus: masteryResult.previousStatus,
        newStatus: masteryResult.newStatus,
        confidence: masteryResult.confidence,
        independentAccuracy: masteryResult.independentAccuracy,
        hintReliance: masteryResult.hintReliance,
      },
      schedule: {
        nextReviewAt: schedulerResult.nextReviewAt?.toISOString() ?? null,
        intervalDays: schedulerResult.intervalDays,
        reasons: schedulerResult.reasons,
      },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/mastery/evidence',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to record game mastery evidence',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Simple misconception detection
function detectMisconception(evidenceType: string, hintsUsed: number): string | null {
  if (evidenceType === 'activity_performance' && hintsUsed === 0) {
    return 'ARITH_FACT_ERROR';
  }
  return null;
}
