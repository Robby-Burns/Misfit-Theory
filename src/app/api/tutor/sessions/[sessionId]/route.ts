import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';

async function getChildSession(request: NextRequest) {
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
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  const { sessionId } = await params;

  try {
    const session = await getChildSession(request);
    if (!session) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'GET /api/tutor/sessions/[sessionId]',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);

    const tutorSession = await tutorRepo.getTutorSession(session, sessionId);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'GET /api/tutor/sessions/[sessionId]',
      latency_ms: Date.now() - startTime,
      tutor_state: tutorSession.state,
      message: 'Tutor session fetched',
    });

    return NextResponse.json({
      tutorSession: {
        id: tutorSession.id,
        state: tutorSession.state,
        currentProblem: tutorSession.currentProblem,
        hintsUsed: tutorSession.hintsUsed,
        parallelExampleActive: tutorSession.parallelExampleActive,
        parallelProblemId: tutorSession.parallelProblemId,
        childId: tutorSession.childId,
        createdAt: tutorSession.createdAt.toISOString(),
        updatedAt: tutorSession.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/tutor/sessions/[sessionId]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to fetch tutor session',
      error: caughtError,
    });

    if (caughtError.message === 'Forbidden') {
      return NextResponse.json(
        { error: 'Session not found or access denied' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
