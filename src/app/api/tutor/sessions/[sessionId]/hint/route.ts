import type { TelemetryEventName } from '@/lib/logger';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';
import { transitionState, getNextHintLevel, type TutorState, type ActionType } from '@/lib/tutor/state-machine';
import type { TutorSessionRecord } from '@/lib/db/repositories/tutor';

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

export async function POST(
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
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/hint',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);

    const tutorSession = await tutorRepo.getTutorSession(session, sessionId);
    const currentState = tutorSession.state as TutorState;

    // Determine next hint level
    const nextHintLevel = getNextHintLevel(currentState);
    if (!nextHintLevel) {
      return NextResponse.json(
        { error: 'No more hints available. Try a parallel worked example.' },
        { status: 400 }
      );
    }

    // Transition to next hint level (server-enforced)
    const tutorSessionWithAttempts = tutorSession as TutorSessionRecord & { incorrectAttemptsAtCurrentHintLevel?: number };
    const incorrectAttemptsAtCurrentHintLevel = tutorSessionWithAttempts.incorrectAttemptsAtCurrentHintLevel ?? 0;
    const transitionResult = transitionState(currentState, 'REQUEST_HINT' as ActionType, {
      verificationStatus: 'unverified_manual_review',
      isCorrect: null,
      hintsUsed: tutorSession.hintsUsed,
      parallelExampleActive: tutorSession.parallelExampleActive,
      retryCount: 0,
      incorrectAttemptsAtCurrentHintLevel,
    });

    if (!transitionResult.success) {
      return NextResponse.json(
        { error: 'Cannot request hint in current state' },
        { status: 400 }
      );
    }

    // Generate hint content based on hint level
    const hintContent = await generateHintContent(tutorSession.currentProblem, nextHintLevel);

    // Update session with new state and hint level
    const updatedSession = await tutorRepo.updateTutorSession(session, sessionId, {
      state: transitionResult.newState,
      hintsUsed: tutorSession.hintsUsed + 1,
      now: new Date(),
    });

    // Telemetry
    logger.telemetry({
      event_name: 'hint_escalated',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        tutor_session_id: sessionId,
        previous_state: currentState,
        new_state: transitionResult.newState,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/hint',
      latency_ms: Date.now() - startTime,
      tutor_state: updatedSession.state,
      message: `Hint ${nextHintLevel} provided`,
    });

    return NextResponse.json({
      hint: hintContent,
      hintLevel: nextHintLevel,
      tutorSession: {
        id: updatedSession.id,
        state: updatedSession.state,
        hintsUsed: updatedSession.hintsUsed,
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
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/hint',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to provide hint',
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

async function generateHintContent(problem: Record<string, unknown>, hintLevel: string): Promise<string> {
  const problemText = problem.text as string ?? 'the problem';
  const expectedAnswer = problem.expected_answer as string ?? '';

  switch (hintLevel) {
    case 'HINT_1_DIRECTION':
      return `Think about what operation you need to solve ${problemText}. What are the key numbers?`;
    case 'HINT_2_NARROW':
      return `Try setting up the calculation: what numbers go where? Remember, the answer is ${expectedAnswer}.`;
    case 'HINT_3_TARGETED':
      return `Step-by-step: 1) Identify the operation, 2) Set up the equation, 3) Calculate carefully. The answer is ${expectedAnswer}.`;
    default:
      return `Here's a hint: look at the problem carefully and think step by step.`;
  }
}
