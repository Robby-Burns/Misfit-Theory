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

export async function GET(request: NextRequest) {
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
        route_or_job: 'GET /api/homework',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    const sessions = await homeworkRepo.listRecentHomeworkSessions(session, session.childId, 20);

    // Get item counts and status summary for each session
    const sessionsWithSummary = await Promise.all(sessions.map(async (sessionItem) => {
      const items = await homeworkRepo.getHomeworkItems(session, sessionItem.id);
      const highConfidenceCount = items.filter(i => i.confidence === 'high' && !i.hasSemanticConflict && !i.confirmedByUser).length;
      const needsConfirmationCount = items.filter(i => i.confidence !== 'high' || i.hasSemanticConflict || i.confirmedByUser).length;
      const confirmedCount = items.filter(i => i.confirmedByUser).length;

      let status = sessionItem.status;
      if (highConfidenceCount > 0 && needsConfirmationCount === 0) {
        status = 'OCR_READY';
      } else if (needsConfirmationCount > 0) {
        status = 'OCR_NEEDS_CONFIRMATION';
      }

      return {
        ...sessionItem,
        itemsSummary: {
          total: items.length,
          highConfidence: highConfidenceCount,
          needsConfirmation: needsConfirmationCount,
          confirmed: confirmedCount,
        },
        status,
      };
    }));

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'GET /api/homework',
      latency_ms: Date.now() - startTime,
      message: 'Recent homework sessions fetched',
    });

    return NextResponse.json({ sessions: sessionsWithSummary });

  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/homework',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to fetch homework sessions',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
