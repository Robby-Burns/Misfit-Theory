import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createTutorRepository } from '@/lib/db/repositories/tutor';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';
import { sanitizeInput, checkAnswerLeak, isProtectedState, type TutorState } from '@/lib/tutor/state-machine';
import { createAIProvider } from '@/lib/ai/adapter';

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
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/message',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { message, expected_answer } = body as {
      message: string;
      expected_answer?: string;
    };

    if (!message || message.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Sanitize input: 2000-char cap + prompt injection detection
    const { sanitized, violations } = sanitizeInput(message.trim());
    if (violations.length > 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/tutor/sessions/[sessionId]/message',
        latency_ms: Date.now() - startTime,
        error_class: 'input_sanitization',
        message: 'Message sanitization violations',
      });
    }

    const db = await getDb();
    const tutorRepo = createTutorRepository(db);

    const tutorSession = await tutorRepo.getTutorSession(session, sessionId);
    const currentState = tutorSession.state as TutorState;

    // Answer-leak guard: check if user message contains answer (shouldn't happen but guard anyway)
    // checkAnswerLeak now takes currentState directly (not an array)
    const answerLeakDetected = isProtectedState(currentState) && expected_answer &&
      checkAnswerLeak(sanitized, expected_answer, currentState);

    // Generate Coach response using AI adapter (streaming)
    let coachResponse: string;

    const aiProvider = createAIProvider();
    try {
      const prompt = `You are a Socratic math tutor. The student is in state: ${currentState}.
Student question: "${sanitized}"
Current problem: ${JSON.stringify(tutorSession.currentProblem)}
${expected_answer ? `Expected answer (DO NOT REVEAL): ${expected_answer}` : ''}

Guidelines:
- Never give the answer directly
- Ask guiding questions
- Encourage thinking
- Keep response under 500 characters
- Be encouraging and supportive`;

      coachResponse = await aiProvider.generateText(prompt, {
        temperature: 0.3,
        maxTokens: 500,
        systemPrompt: 'You are a Socratic math tutor for K-12 students. Guide, never give answers.',
      });

      // Post-generation answer-leak check
      if (isProtectedState(currentState) && expected_answer && checkAnswerLeak(coachResponse, expected_answer, currentState)) {
        coachResponse = "That's a great question! Let me help you think through this step by step. What do you notice about the problem so far?";
      }
    } catch {
      coachResponse = "I'm here to help you think through this! What part of the problem feels unclear? Try explaining what you understand so far.";
    }

    // Telemetry
    logger.telemetry({
      event_name: 'problem_attempted',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        tutor_session_id: sessionId,
        coach_interaction: true,
        state: currentState,
        answer_leak_detected: answerLeakDetected,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/message',
      latency_ms: Date.now() - startTime,
      tutor_state: currentState,
      message: 'Coach message processed',
    });

    return NextResponse.json({
      response: coachResponse,
      answerLeakDetected,
      state: currentState,
    });
  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/tutor/sessions/[sessionId]/message',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to process coach message',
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
