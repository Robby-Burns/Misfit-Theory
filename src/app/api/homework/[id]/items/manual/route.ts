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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  const { id } = await params;

  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'POST /api/homework/[id]/items/manual',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { problemNumber, equation } = body as {
      problemNumber?: string;
      equation: string;
    };

    if (!equation || equation.trim().length === 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/[id]/items/manual',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'Empty equation in manual fallback',
      });
      return NextResponse.json(
        { error: 'Enter the problem text before confirming.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    // Verify homework session exists and belongs to this child
    await homeworkRepo.getHomeworkSession(session, id);

    // Get existing items to find the image reference
    const existingItems = await homeworkRepo.getHomeworkItems(session, id);
    const rawImageRef = existingItems.length > 0 ? existingItems[0].rawImageRef : null;

    const now = new Date();

    // Create homework item (manually confirmed)
    const homeworkItem = await homeworkRepo.createHomeworkItem({
      familyId: session.familyId,
      childId: session.childId,
      homeworkSessionId: id,
      conceptId: null,
      problemNumber: problemNumber || null,
      rawText: equation.trim(),
      confidence: 'high', // Manual entry is high confidence
      confirmedByUser: true,
      hasSemanticConflict: false,
      rawImageRef,
      rawOcrJson: {
        problemNumber: problemNumber || null,
        rawText: equation.trim(),
        confidence: 'high',
        manualFallback: true,
      },
      now,
    });

    // Create OCR extraction record
    await homeworkRepo.createOcrExtraction({
      familyId: session.familyId,
      childId: session.childId,
      homeworkItemId: homeworkItem.id,
      rawImageRef,
      rawOcrJson: { manualFallback: true, rawText: equation.trim() },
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
        homework_session_id: id,
        homework_item_id: homeworkItem.id,
        manual_fallback: true,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/homework/[id]/items/manual',
      latency_ms: Date.now() - startTime,
      message: 'Manual fallback problem created',
    });

    return NextResponse.json({
      homeworkItem,
      unlocked: true,
      message: 'Problem added and ready to solve',
    });

  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/homework/[id]/items/manual',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Manual fallback failed',
      error: caughtError,
    });

    if (caughtError.message === 'Forbidden') {
      return NextResponse.json(
        { error: 'Worksheet not found or unavailable' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
