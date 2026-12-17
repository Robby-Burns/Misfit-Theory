import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createHomeworkRepository } from '@/lib/db/repositories/homework';
import { createStorageAdapter } from '@/lib/storage';
import { processWorksheetOcr, validateImageFile } from '@/lib/ocr';
import { logger, generateRequestId, hashChildId } from '@/lib/logger';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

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

export async function POST(request: NextRequest) {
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
        route_or_job: 'POST /api/homework/upload',
        latency_ms: Date.now() - startTime,
        error_class: 'authentication_failed',
        message: 'No valid child session',
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const manualEntry = formData.get('manual') === 'true';

    if (manualEntry) {
      return NextResponse.json(
        { error: 'Use /api/homework/manual for manual entry' },
        { status: 400 }
      );
    }

    if (!file) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/upload',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'No file provided',
      });
      return NextResponse.json(
        { error: 'No file provided. Please choose a JPEG, PNG, or WebP image (or type your problem manually).' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/upload',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: 'File exceeds 10MB limit',
      });
      return NextResponse.json(
        { error: 'This photo is over 10 MB. Try a smaller photo or type your problem manually.' },
        { status: 400 }
      );
    }

    // Validate magic bytes
    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateImageFile(buffer);
    if (!validation.valid) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session.familyId,
        actor_role: session.actorRole,
        child_id_hash: hashChildId(session.childId),
        route_or_job: 'POST /api/homework/upload',
        latency_ms: Date.now() - startTime,
        error_class: 'validation_error',
        message: validation.error || 'Invalid file type',
      });
      return NextResponse.json(
        { error: validation.error || 'That file isn\'t a supported photo. Please choose a JPEG, PNG, or WebP image (or type your problem manually).' },
        { status: 400 }
      );
    }

    // Get signed upload URL
    const storage = createStorageAdapter();
    const uploadResult = await storage.getUploadUrl({
      familyId: session.familyId,
      childId: session.childId,
      filename: file.name,
      contentType: validation.contentType as 'image/jpeg' | 'image/png' | 'image/webp',
      maxSizeBytes: MAX_FILE_SIZE,
    });

    // Upload to storage
    const uploadResponse = await fetch(uploadResult.uploadUrl, {
      method: 'PUT',
      headers: uploadResult.headers,
      body: buffer,
    });

    if (!uploadResponse.ok) {
      throw new Error('Storage upload failed');
    }

    // Create homework session
    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);
    const now = new Date();

    const homeworkSession = await homeworkRepo.createHomeworkSession({
      familyId: session.familyId,
      childId: session.childId,
      title: file.name.replace(/\.[^/.]+$/, ''),
      status: 'OCR_PENDING',
      dueAt: null,
      now,
    });

    // Create OCR extraction record (pending)
    await homeworkRepo.createOcrExtraction({
      familyId: session.familyId,
      childId: session.childId,
      homeworkItemId: null,
      rawImageRef: uploadResult.objectKey,
      rawOcrJson: {},
      perElementConfidence: {},
      ocrStatus: 'OCR_PENDING',
      now,
    });

    // Emit telemetry
    logger.telemetry({
      event_name: 'homework_uploaded',
      family_id: session.familyId,
      child_id_hash: hashChildId(session.childId),
      request_id: requestId,
      event_payload: {
        homework_session_id: homeworkSession.id,
        file_size: file.size,
        content_type: validation.contentType,
        object_key: uploadResult.objectKey,
      },
    });

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: session.familyId,
      actor_role: session.actorRole,
      child_id_hash: hashChildId(session.childId),
      route_or_job: 'POST /api/homework/upload',
      latency_ms: Date.now() - startTime,
      message: 'Homework uploaded, OCR started',
    });

    // Start async OCR processing (fire and forget)
    processOcrAsync(homeworkSession.id, uploadResult.objectKey, session.familyId, session.childId, requestId);

    return NextResponse.json({
      homeworkSessionId: homeworkSession.id,
      status: 'OCR_PENDING',
      redirectTo: `/homework/${homeworkSession.id}`,
    });

  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'POST /api/homework/upload',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Homework upload failed',
      error: caughtError,
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processOcrAsync(
  homeworkSessionId: string,
  objectKey: string,
  familyId: string,
  childId: string,
  requestId: string
) {
  try {
    const db = await getDb();
    const homeworkRepo = createHomeworkRepository(db);

    // Process OCR
    const ocrResult = await processWorksheetOcr(objectKey, familyId, childId);

    // Create homework items from OCR results
    for (const item of ocrResult.items) {
      const homeworkItem = await homeworkRepo.createHomeworkItem({
        familyId,
        childId,
        homeworkSessionId,
        conceptId: null,
        problemNumber: item.problemNumber,
        rawText: item.rawText,
        confidence: item.confidence,
        confirmedByUser: false,
        hasSemanticConflict: item.hasSemanticConflict,
        rawImageRef: objectKey,
        rawOcrJson: {
          problemNumber: item.problemNumber,
          rawText: item.rawText,
          confidence: item.confidence,
          boundingBox: item.boundingBox,
          perElementConfidence: item.perElementConfidence as unknown as Record<string, unknown>,
          hasSemanticConflict: item.hasSemanticConflict,
          conflictReason: item.conflictReason,
        },
        now: new Date(),
      });

      // Create OCR extraction for each item
      await homeworkRepo.createOcrExtraction({
        familyId,
        childId,
        homeworkItemId: homeworkItem.id,
        rawImageRef: objectKey,
        rawOcrJson: ocrResult.rawOcrJson,
        perElementConfidence: ocrResult.perElementConfidence as unknown as Record<string, unknown>,
        ocrStatus: item.confidence === 'high' && !item.hasSemanticConflict
          ? 'OCR_READY'
          : 'OCR_NEEDS_CONFIRMATION',
        now: new Date(),
      });
    }

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: familyId,
      actor_role: 'System_Internal',
      child_id_hash: hashChildId(childId),
      route_or_job: 'OCR_PROCESSING',
      latency_ms: ocrResult.ocrJobDurationMs,
      message: 'OCR processing completed',
    });

  } catch (error) {
    const caughtError = error instanceof Error ? error : new Error(String(error));
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: familyId,
      actor_role: 'System_Internal',
      child_id_hash: hashChildId(childId),
      route_or_job: 'OCR_PROCESSING',
      latency_ms: 0,
      error_class: 'internal_error',
      message: 'OCR processing failed',
      error: caughtError,
    });
  }
}
