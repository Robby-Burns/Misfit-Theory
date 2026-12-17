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

export async function GET(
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
        route_or_job: 'GET /api/homework/[id]/status',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    // Verify homework session belongs to this child
    await homeworkRepo.getHomeworkSession(session, id);

    // Get items to determine status
    const items = await homeworkRepo.getHomeworkItems(session, id);

    // Check OCR extraction status
    const ocrExtractions = await Promise.all(
      items.map(item => homeworkRepo.getOcrExtraction(session, item.id))
    );

    const pendingExtractions = ocrExtractions.filter(e => e && e.ocrStatus === 'OCR_PENDING');
    const failedExtractions = ocrExtractions.filter(e => e && e.ocrStatus === 'OCR_FAILED');
    const needsConfirmationExtractions = ocrExtractions.filter(e => e && e.ocrStatus === 'OCR_NEEDS_CONFIRMATION');
    const readyExtractions = ocrExtractions.filter(e => e && e.ocrStatus === 'OCR_READY');
    const manualFallbackExtractions = ocrExtractions.filter(e => e && e.ocrStatus === 'OCR_MANUAL_FALLBACK');

    let status: 'OCR_PENDING' | 'OCR_NEEDS_CONFIRMATION' | 'OCR_READY' | 'OCR_FAILED' | 'OCR_MANUAL_FALLBACK' = 'OCR_PENDING';
    let staleRecovered = false;

    if (failedExtractions.length > 0 || manualFallbackExtractions.length > 0) {
      status = 'OCR_MANUAL_FALLBACK';
    } else if (pendingExtractions.length === 0) {
      if (needsConfirmationExtractions.length > 0) {
        status = 'OCR_NEEDS_CONFIRMATION';
      } else if (readyExtractions.length > 0) {
        status = 'OCR_READY';
      }
    }

    // Check for stale jobs (OCR_PENDING for > 60 seconds)
    const now = new Date();
    const staleThreshold = 60 * 1000; // 60 seconds
    for (const extraction of pendingExtractions) {
      if (extraction && now.getTime() - extraction.createdAt.getTime() > staleThreshold) {
        // Mark as stale recovered
        await homeworkRepo.updateOcrExtractionStatus(session, extraction.id, 'OCR_MANUAL_FALLBACK', now);
        staleRecovered = true;
        status = 'OCR_MANUAL_FALLBACK';
      }
    }

    const itemsSummary = {
      total: items.length,
      pending: pendingExtractions.length,
      needsConfirmation: needsConfirmationExtractions.length,
      ready: readyExtractions.length,
      failed: failedExtractions.length,
      manualFallback: manualFallbackExtractions.length,
    };

    // Estimate OCR job duration
    const completedExtractions = ocrExtractions.filter(e => e && e.ocrStatus !== 'OCR_PENDING');
    const ocrJobDurationMs = completedExtractions.length > 0
      ? Math.max(...completedExtractions.map(e => e!.updatedAt.getTime() - e!.createdAt.getTime()))
      : 0;

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'GET /api/homework/[id]/status',
      latency_ms: Date.now() - startTime,
      message: 'OCR status fetched',
    });

    return NextResponse.json({
      status,
      itemsSummary,
      staleRecovered,
      ocrJobDurationMs,
    });

  } catch (error) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json(
        { error: 'Worksheet not found or unavailable' },
        { status: 403 }
      );
    }

    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/homework/[id]/status',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to fetch OCR status',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
