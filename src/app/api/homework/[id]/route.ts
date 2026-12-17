import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createHomeworkRepository } from '@/lib/db/repositories/homework';
import { createStorageAdapter } from '@/lib/storage';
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
        route_or_job: 'GET /api/homework/[id]',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    // Get homework session
    const homeworkSession = await homeworkRepo.getHomeworkSession(session, id);

    // Get homework items
    const items = await homeworkRepo.getHomeworkItems(session, id);

    // Get signed image URL for the worksheet
    const storage = createStorageAdapter();
    let imageUrl: string | null = null;
    let imageExpiresAt: Date | null = null;

    if (items.length > 0 && items[0].rawImageRef) {
      const readResult = await storage.getReadUrl({
        familyId: session.familyId,
        childId: session.childId,
        objectKey: items[0].rawImageRef,
        ttlSeconds: 3600, // 1 hour
      });
      imageUrl = readResult.readUrl;
      imageExpiresAt = readResult.expiresAt;
    }

    // Determine overall status
    const highConfidenceCount = items.filter(i => i.confidence === 'high' && !i.hasSemanticConflict && !i.confirmedByUser).length;
    const needsConfirmationCount = items.filter(i => (i.confidence !== 'high' || i.hasSemanticConflict) && !i.confirmedByUser).length;
    const confirmedCount = items.filter(i => i.confirmedByUser).length;

    let status = homeworkSession.status;
    if (highConfidenceCount > 0 && needsConfirmationCount === 0 && confirmedCount === 0) {
      status = 'OCR_READY';
    } else if (needsConfirmationCount > 0) {
      status = 'OCR_NEEDS_CONFIRMATION';
    } else if (confirmedCount > 0) {
      status = 'OCR_READY';
    }

    // Build items with full details including signed URLs
    const itemsWithDetails = await Promise.all(items.map(async (item) => {
      let itemImageUrl: string | null = null;
      if (item.rawImageRef) {
        const readResult = await storage.getReadUrl({
          familyId: session.familyId,
          childId: session.childId,
          objectKey: item.rawImageRef,
          ttlSeconds: 3600,
        });
        itemImageUrl = readResult.readUrl;
      }

      await homeworkRepo.getOcrExtraction(session, item.id);

      return {
        ...item,
        imageUrl: itemImageUrl,
        boundingBox: item.rawOcrJson?.boundingBox || { x: 0.1, y: 0.1, width: 0.8, height: 0.3 },
        perElementConfidence: item.rawOcrJson?.perElementConfidence || {},
        hasSemanticConflict: item.hasSemanticConflict,
        conflictReason: item.rawOcrJson?.conflictReason || null,
        rawOcrJson: item.rawOcrJson, // Immutable original
      };
    }));

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'GET /api/homework/[id]',
      latency_ms: Date.now() - startTime,
      message: 'Homework session details fetched',
    });

    return NextResponse.json({
      homeworkSession: {
        ...homeworkSession,
        status,
        imageUrl,
        imageExpiresAt,
      },
      items: itemsWithDetails,
      summary: {
        total: items.length,
        highConfidence: highConfidenceCount,
        needsConfirmation: needsConfirmationCount,
        confirmed: confirmedCount,
      },
    });

  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    if (caughtError.message === 'Forbidden') {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'GET /api/homework/[id]',
        latency_ms: Date.now() - startTime,
        error_class: 'forbidden',
        message: 'Cross-child access attempt',
      });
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
      route_or_job: 'GET /api/homework/[id]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to fetch homework session',
      error: caughtError,
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
