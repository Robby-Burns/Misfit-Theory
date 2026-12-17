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
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  const { id, itemId } = await params;

  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: 'POST /api/homework/[id]/items/[itemId]/confirm',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { confirmedText, corrections, confirmedElements } = body as {
      confirmedText: string;
      corrections?: Record<string, unknown>;
      confirmedElements?: Record<string, unknown>;
    };

    if (!confirmedText || confirmedText.trim().length === 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/[id]/items/[itemId]/confirm',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'Empty confirmation text',
      });
      return NextResponse.json(
        { error: 'Enter the problem text before confirming.' },
        { status: 400 }
      );
    }

    // Basic math syntax validation (simplified - real validation via S-1.2 verifier)
    const mathSyntaxErrors = validateMathSyntax(confirmedText.trim());
    if (mathSyntaxErrors.length > 0) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/[id]/items/[itemId]/confirm',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'Math syntax validation failed',
      });
      // Non-blocking - allow confirmation with warning
      return NextResponse.json(
        {
          error: 'Check matching parentheses or operators \u2014 e.g., use `3/4` for fractions.',
          warning: true,
          guidance: mathSyntaxErrors,
        },
        { status: 400 }
      );
    }

    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    // Get current item to preserve raw_ocr_json
    const currentItem = await homeworkRepo.getHomeworkItem(session, id, itemId);

    // Update item with confirmation
    const updatedItem = await homeworkRepo.updateHomeworkItem(session, id, itemId, {
      confirmedByUser: true,
      confirmedText: confirmedText.trim(),
      corrections: corrections || { userText: confirmedText.trim() },
      confirmedElements: confirmedElements || {},
      hasSemanticConflict: false, // Resolved by confirmation
      now: new Date(),
    });

    // Emit telemetry
    logger.telemetry({
      event_name: 'ocr_gate_confirmed',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        homework_session_id: id,
        homework_item_id: itemId,
        had_conflict: currentItem.hasSemanticConflict,
        original_confidence: currentItem.confidence,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/homework/[id]/items/[itemId]/confirm',
      latency_ms: Date.now() - startTime,
      message: 'Problem confirmed and unlocked',
    });

    return NextResponse.json({
      homeworkItem: updatedItem,
      unlocked: true,
      message: 'Problem confirmed and ready to solve',
    });

  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/homework/[id]/items/[itemId]/confirm',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Confirmation failed',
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

function validateMathSyntax(text: string): string[] {
  const errors: string[] = [];

  // Check balanced parentheses
  let parenCount = 0;
  for (const char of text) {
    if (char === '(') parenCount++;
    if (char === ')') parenCount--;
    if (parenCount < 0) {
      errors.push('Unmatched closing parenthesis');
      break;
    }
  }
  if (parenCount > 0) {
    errors.push('Unmatched opening parenthesis');
  }

  // Check for empty operators
  if (/[+\-*/^]\s*[+\-*/^]/.test(text)) {
    errors.push('Consecutive operators detected');
  }

  return errors;
}
