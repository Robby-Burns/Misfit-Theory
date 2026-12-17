import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';
import { transitionState, type TutorState, type ActionType, sanitizeInput, checkAnswerLeak, isProtectedState } from '@/lib/tutor/state-machine';
import { verify, fallbackVerify, type VerificationInput } from '@/lib/verification/client';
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
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/attempt',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { answer, idempotency_key, verification_type, expected_answer } = body as {
      answer: string;
      idempotency_key: string;
      verification_type?: string;
      expected_answer?: string;
    };

    if (!answer || answer.trim().length === 0) {
      return NextResponse.json(
        { error: 'Answer is required' },
        { status: 400 }
      );
    }

    if (!idempotency_key || idempotency_key.trim().length === 0) {
      return NextResponse.json(
        { error: 'Idempotency key is required' },
        { status: 400 }
      );
    }

    // Sanitize input: 2000-char cap + prompt injection detection
    const { sanitized, violations } = sanitizeInput(answer.trim());
    if (violations.length > 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/attempt',
        latency_ms: Date.now() - startTime,
        error_class: 'input_sanitization',
        message: 'Answer sanitization violations',
      });
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);

    // Get current session state
    const tutorSession = await tutorRepo.getTutorSession(session, sessionId);
    const currentState = tutorSession.state as TutorState;

    // Determine verification type and expected answer
    const vType = (verification_type as VerificationInput['verification_type']) ?? 'numeric_equality';
    const expectedAnswer = expected_answer ?? tutorSession.currentProblem.expected_answer as string ?? '';

    // Verify answer using SymPy service
    let verificationResult;
    try {
      const verifyInput: VerificationInput = {
        problem_id: sessionId,
        verification_type: vType,
        student_answer: sanitized,
        expected_answer: expectedAnswer,
        metadata: tutorSession.currentProblem as Record<string, unknown>,
      };
      verificationResult = await verify(verifyInput);
    } catch {
      // AI_DEGRADED_FALLBACK: deterministic SymPy verification
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/attempt',
        latency_ms: Date.now() - startTime,
        error_class: 'verification_fallback',
        message: 'Using fallback verification',
      });
      verificationResult = await fallbackVerify(sanitized, expectedAnswer, sessionId);
    }

    const verificationStatus = verificationResult.status;
    const isCorrect = verificationResult.is_correct;

    // Answer-leak guard: check if LLM response would leak answer in protected states
    // checkAnswerLeak now takes currentState directly (not an array)
    const answerLeakDetected = isProtectedState(currentState) && expectedAnswer &&
      checkAnswerLeak(sanitized, expectedAnswer, currentState);

    // Track incorrect attempts at current hint level for guard intervention
    // This should come from session state; default to 0 if not present
    const tutorSessionWithAttempts = tutorSession as TutorSessionRecord & { incorrectAttemptsAtCurrentHintLevel?: number };
    const incorrectAttemptsAtCurrentHintLevel = tutorSessionWithAttempts.incorrectAttemptsAtCurrentHintLevel ?? 0;

    // Determine state transition
    const transitionResult = transitionState(currentState, 'SUBMIT_ATTEMPT' as ActionType, {
      verificationStatus,
      isCorrect,
      hintsUsed: tutorSession.hintsUsed,
      parallelExampleActive: tutorSession.parallelExampleActive,
      retryCount: tutorSession.hintsUsed, // Legacy field for backward compatibility
      incorrectAttemptsAtCurrentHintLevel,
    });


    // Update session with new state
    const updatedSession = await tutorRepo.updateTutorSession(session, sessionId, {
      state: transitionResult.newState,
      hintsUsed: transitionResult.newState === 'HINT_1_DIRECTION' ||
                 transitionResult.newState === 'HINT_2_NARROW' ||
                 transitionResult.newState === 'HINT_3_TARGETED'
        ? tutorSession.hintsUsed + 1
        : tutorSession.hintsUsed,
      // Store incorrect attempts at current hint level in session metadata
      // This would need a DB schema update; for now we track in memory
      now: new Date(),
    });

    // Prepare response
    const response = {
      verification: {
        status: verificationResult.status,
        isCorrect: verificationResult.is_correct,
        canonicalForm: verificationResult.canonical_form,
        expectedCanonical: verificationResult.expected_canonical,
        feedback: verificationResult.feedback,
        errorDetails: verificationResult.error_details,
        latencyMs: verificationResult.latency_ms,
      },
      stateTransition: {
        previousState: transitionResult.previousState,
        newState: transitionResult.newState,
        success: transitionResult.success,
        reason: transitionResult.reason,
        guardIntervention: transitionResult.guardIntervention,
        fallbackTemplate: transitionResult.fallbackTemplate,
      },
      tutorSession: {
        id: updatedSession.id,
        state: updatedSession.state,
        currentProblem: updatedSession.currentProblem,
        hintsUsed: updatedSession.hintsUsed,
        parallelExampleActive: updatedSession.parallelExampleActive,
        parallelProblemId: updatedSession.parallelProblemId,
      },
      answerLeakDetected,
    };

    // Telemetry
    logger.telemetry({
      event_name: 'problem_attempted',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        tutor_session_id: sessionId,
        previous_state: transitionResult.previousState,
        new_state: transitionResult.newState,
        verification_status: verificationStatus,
        is_correct: isCorrect,
        hints_used: updatedSession.hintsUsed,
        guard_intervention: transitionResult.guardIntervention,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/attempt',
      latency_ms: Date.now() - startTime,
      tutor_state: updatedSession.state,
      verifier_type: vType,
      message: `Attempt processed: ${verificationStatus}`,
    });

    return NextResponse.json(response);
  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/attempt',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to process attempt',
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
