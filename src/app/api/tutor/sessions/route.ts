import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { createHomeworkRepository } from '@/lib/db/repositories/homework';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';
import { sanitizeInput } from '@/lib/tutor/state-machine';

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

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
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
        route_or_job: 'POST /api/tutor/sessions',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { homework_item_id, concept_id, campaign_id, initial_problem: initialProblemInput, idempotency_key } = body as {
      homework_item_id?: string;
      concept_id?: string;
      campaign_id?: string;
      initial_problem?: Record<string, unknown>;
      idempotency_key?: string;
    };

    // Use let for reassignment
    let initialProblem = initialProblemInput;

    // Sanitize initial problem input
    const problemText = JSON.stringify(initialProblem ?? {});
    const { violations } = sanitizeInput(problemText);
    if (violations.length > 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/tutor/sessions',
        latency_ms: Date.now() - startTime,
        error_class: 'input_sanitization',
        message: 'Input sanitization violations',
      });
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);
    const homeworkRepo = createHomeworkRepository(db);

    let conceptId = concept_id ?? null;
    const homeworkItemId = homework_item_id ?? null;

    // If homework_item_id provided, verify it belongs to this child and is confirmed
    if (homeworkItemId) {
      try {
        const item = await homeworkRepo.getHomeworkItem(session, '', homeworkItemId);
        if (!item.confirmedByUser) {
          return NextResponse.json(
            { error: 'Homework item must be confirmed before starting tutor session' },
            { status: 400 }
          );
        }
        conceptId = item.conceptId;
        // Extract problem from confirmed item
        if (!initialProblem && item.rawText) {
          initialProblem = { prompt: item.rawText, type: 'homework_item' };
        }
      } catch {
        return NextResponse.json(
          { error: 'Homework item not found or access denied' },
          { status: 404 }
        );
      }
    }

    // Fallback: concept_id must be provided if no homework item
    if (!conceptId && !homeworkItemId) {
      return NextResponse.json(
        { error: 'Either homework_item_id or concept_id is required' },
        { status: 400 }
      );
    }

    // Default initial problem if none provided
    const problem = initialProblem ?? { prompt: 'Solve the problem.', type: 'concept_fallback', conceptId };

    // Check for existing session with same idempotency_key (offline recovery)
    if (idempotency_key) {
      // In a real implementation, we'd check a recovery table
      // For now, we'll create a new session
    }

    const tutorSession = await tutorRepo.createTutorSession({
      familyId: session.familyId,
      childId: session.childId,
      conceptId,
      homeworkItemId,
      campaignId: campaign_id ?? null,
      initialProblem: problem,
      now: new Date(),
    });

    logger.telemetry({
      event_name: 'problem_attempted',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        tutor_session_id: tutorSession.id,
        concept_id: conceptId,
        homework_item_id: homeworkItemId,
        initial_state: tutorSession.state,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/tutor/sessions',
      latency_ms: Date.now() - startTime,
      tutor_state: tutorSession.state,
      message: 'Tutor session started',
    });

    return NextResponse.json({
      tutorSession: {
        id: tutorSession.id,
        state: tutorSession.state,
        currentProblem: tutorSession.currentProblem,
        hintsUsed: tutorSession.hintsUsed,
        createdAt: tutorSession.createdAt.toISOString(),
      },
      message: 'Tutor session created. Start solving!',
    });
  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/tutor/sessions',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to create tutor session',
      error: caughtError,
    });

    if (caughtError.message === 'Forbidden') {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
