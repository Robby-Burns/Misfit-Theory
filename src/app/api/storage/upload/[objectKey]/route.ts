import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { logger, generateRequestId } from '@/lib/logger';

// In-memory storage for local development
const localStorage = new Map<string, Buffer>();

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ objectKey: string }> }
) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  const { objectKey } = await params;

  try {
    const buffer = Buffer.from(await request.arrayBuffer());

    localStorage.set(objectKey, buffer);

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: 'System_Internal',
      child_id_hash: null,
      route_or_job: 'PUT /api/storage/upload/[objectKey]',
      latency_ms: Date.now() - startTime,
      message: 'File uploaded to local storage',
    });

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'PUT /api/storage/upload/[objectKey]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Storage upload failed',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
