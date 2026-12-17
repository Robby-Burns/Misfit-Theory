import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';
import { transitionState, type TutorState, type ActionType } from '@/lib/tutor/state-machine';
import { createAIProvider } from '@/lib/ai/adapter';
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
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/advance',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body as { action: 'REQUEST_PARALLEL_EXAMPLE' | 'RETURN_TO_ORIGINAL' };

    if (!action || !['REQUEST_PARALLEL_EXAMPLE', 'RETURN_TO_ORIGINAL'].includes(action)) {
      return NextResponse.json(
        { error: 'Valid action required: REQUEST_PARALLEL_EXAMPLE or RETURN_TO_ORIGINAL' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);

    const tutorSession = await tutorRepo.getTutorSession(session, sessionId);
    const currentState = tutorSession.state as TutorState;

    // Validate action is allowed in current state
    if (action === 'REQUEST_PARALLEL_EXAMPLE' && currentState === 'PARALLEL_WORKED_EXAMPLE') {
      return NextResponse.json(
        { error: 'Already in parallel worked example' },
        { status: 400 }
      );
    }
    if (action === 'RETURN_TO_ORIGINAL' && currentState !== 'PARALLEL_WORKED_EXAMPLE') {
      return NextResponse.json(
        { error: 'Can only return to original from parallel worked example' },
        { status: 400 }
      );
    }

    // Transition state
    const tutorSessionWithAttempts = tutorSession as TutorSessionRecord & { incorrectAttemptsAtCurrentHintLevel?: number };
    const incorrectAttemptsAtCurrentHintLevel = tutorSessionWithAttempts.incorrectAttemptsAtCurrentHintLevel ?? 0;
    const transitionResult = transitionState(currentState, action as ActionType, {
      verificationStatus: 'unverified_manual_review',
      isCorrect: null,
      hintsUsed: tutorSession.hintsUsed,
      parallelExampleActive: tutorSession.parallelExampleActive,
      retryCount: 0,
      incorrectAttemptsAtCurrentHintLevel,
    });

    if (!transitionResult.success) {
      return NextResponse.json(
        { error: `Cannot ${action} in current state: ${currentState}` },
        { status: 400 }
      );
    }

    let parallelProblem = null;
    let newParallelExampleActive = tutorSession.parallelExampleActive;
    let newParallelProblemId = tutorSession.parallelProblemId;

    if (action === 'REQUEST_PARALLEL_EXAMPLE') {
      // Generate parallel worked example with distinct numbers
      const aiProvider = createAIProvider();
      try {
        const prompt = `Generate a parallel worked example for this math problem.
Original problem: ${JSON.stringify(tutorSession.currentProblem)}
Requirements:
- Same concept/structure, DIFFERENT numbers
- Show step-by-step solution
- Mark clearly as "Different Numbers" example
- Keep it simple and clear

Return JSON: { "problem": "...", "solution": "...", "distinctFromOriginal": true }`;

        const response = await aiProvider.generateText(prompt, {
          temperature: 0.3,
          maxTokens: 1000,
          systemPrompt: 'You generate parallel worked examples for math tutoring. Always use different numbers from the original.',
        });

        try {
          parallelProblem = JSON.parse(response);
        } catch {
          parallelProblem = {
            problem: 'Practice: If 3 × 4 = 12, what is 3 × 5?',
            solution: '3 × 5 = 15',
            distinctFromOriginal: true,
          };
        }
      } catch {
        parallelProblem = {
          problem: 'Practice: If 3 × 4 = 12, what is 3 × 5?',
          solution: '3 × 5 = 15',
          distinctFromOriginal: true,
        };
      }

      newParallelExampleActive = true;
      newParallelProblemId = `parallel_${Date.now()}`;
    } else if (action === 'RETURN_TO_ORIGINAL') {
      newParallelExampleActive = false;
      newParallelProblemId = null;
    }

    // Update session
    const updatedSession = await tutorRepo.updateTutorSession(session, sessionId, {
      state: transitionResult.newState,
      currentProblem: parallelProblem ? { ...tutorSession.currentProblem, parallelProblem } : tutorSession.currentProblem,
      parallelExampleActive: newParallelExampleActive,
      parallelProblemId: newParallelProblemId,
      now: new Date(),
    });

    // Telemetry
    if (action === 'REQUEST_PARALLEL_EXAMPLE') {
      logger.telemetry({
        event_name: 'parallel_example_shown',
        family_id: session.familyId,
        child_id_hash: hashChildId(session.childId),
        request_id: requestId,
        event_payload: {
          tutor_session_id: sessionId,
          parallel_problem_id: newParallelProblemId,
        },
      });
    }

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/advance',
      latency_ms: Date.now() - startTime,
      tutor_state: updatedSession.state,
      message: `Advanced: ${action}`,
    });

    return NextResponse.json({
      action,
      parallelProblem,
      tutorSession: {
        id: updatedSession.id,
        state: updatedSession.state,
        parallelExampleActive: updatedSession.parallelExampleActive,
        parallelProblemId: updatedSession.parallelProblemId,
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
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/advance',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to process advance action',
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
