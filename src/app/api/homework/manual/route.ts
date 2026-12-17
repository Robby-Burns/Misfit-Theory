import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createHomeworkRepository } from '@/lib/db/repositories/homework';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';

async function getSessionFromRequest(request: NextRequest) {
  const token = request.cookies.get('child_session')?.value;
  if (!token) return null;

  const { createHash } = await import('node:crypto');
  const tokenHash = createHash('sha256').update(token, 'utf8').digest('hex');

  const db = await getDb();
  const { createSessionRepository } = await import('@/lib/db/repositories/sessions');
  const sessionRepo = createSessionRepository(db);

  const sessionRecord = await sessionRepo.findActiveSessionByTokenHash(tokenHash, new Date());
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

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const startTime = Date.now();

  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'POST /api/homework/manual',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { problemNumber, equation, rawImageRef } = body as {
      problemNumber?: string;
      equation: string;
      rawImageRef?: string;
    };

    if (!equation || equation.trim().length === 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/manual',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'Empty equation provided',
      });
      return NextResponse.json(
        { error: 'Enter the problem text before confirming.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);
    const now = new Date();

    // Create a homework session if needed (for manual entry without upload)
    let homeworkSessionId: string;
    const existingSessions = await homeworkRepo.listRecentHomeworkSessions(session, session.childId, 1);

    if (existingSessions.length > 0 && existingSessions[0].status === 'OCR_MANUAL_FALLBACK') {
      homeworkSessionId = existingSessions[0].id;
    } else {
      const homeworkSession = await homeworkRepo.createHomeworkSession({
        familyId: session.familyId,
        childId: session.childId,
        title: 'Manual Entry',
        status: 'OCR_MANUAL_FALLBACK',
        dueAt: null,
        now,
      });
      homeworkSessionId = homeworkSession.id;
    }

    // Create homework item (manually confirmed)
    const homeworkItem = await homeworkRepo.createHomeworkItem({
      familyId: session.familyId,
      childId: session.childId,
      homeworkSessionId,
      conceptId: null,
      problemNumber: problemNumber || null,
      rawText: equation.trim(),
      confidence: 'high', // Manual entry is treated as high confidence
      confirmedByUser: true,
      hasSemanticConflict: false,
      rawImageRef: rawImageRef || null,
      rawOcrJson: {
        problemNumber: problemNumber || null,
        rawText: equation.trim(),
        confidence: 'high',
        manualEntry: true,
      },
      now,
    });

    // Create OCR extraction record
    await homeworkRepo.createOcrExtraction({
      familyId: session.familyId,
      childId: session.childId,
      homeworkItemId: homeworkItem.id,
      rawImageRef: rawImageRef || null,
      rawOcrJson: { manualEntry: true, rawText: equation.trim() },
      perElementConfidence: {},
      ocrStatus: 'OCR_MANUAL_FALLBACK',
      now,
    });

    // Emit telemetry
    logger.telemetry({
      event_name: 'ocr_gate_confirmed',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        homework_session_id: homeworkSessionId,
        homework_item_id: homeworkItem.id,
        manual_entry: true,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/homework/manual',
      latency_ms: Date.now() - startTime,
      message: 'Manual problem entry created',
    });

    return NextResponse.json({
      homeworkSessionId,
      homeworkItemId: homeworkItem.id,
      status: 'OCR_MANUAL_FALLBACK',
      redirectTo: `/workspace/${homeworkItem.id}`, // Will route to S-1.4 workspace
    });

  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/homework/manual',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Manual entry failed',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
