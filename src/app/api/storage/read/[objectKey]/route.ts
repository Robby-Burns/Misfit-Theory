import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { logger, generateRequestId } from '@/lib/logger';

// In-memory storage for local development (shared with upload)
const localStorage = new Map<string, Buffer>();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ objectKey: string }> }
) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  const { objectKey } = await params;

  try {
    // Check for expiry parameter (signed URL validation)
    const expiresParam = request.nextUrl.searchParams.get('expires');
    if (expiresParam) {
      const expiresAt = new Date(expiresParam);
      if (expiresAt < new Date()) {
        logger.warn({
          request_id: requestId,
          timestamp: new Date().toISOString(),
          family_id: null,
          actor_role: 'System_Internal',
          child_id_hash: null,
          route_or_job: 'GET /api/storage/read/[objectKey]',
          latency_ms: Date.now() - startTime,
          error_class: 'validation_error',
          message: 'Signed URL expired',
        });
        return NextResponse.json({ error: 'Signed URL expired' }, { status: 403 });
      }
    }

    const buffer = localStorage.get(objectKey);
    if (!buffer) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: 'System_Internal',
        child_id_hash: null,
        route_or_job: 'GET /api/storage/read/[objectKey]',
        latency_ms: Date.now() - startTime,
        error_class: 'not_found',
        message: 'Object not found',
      });
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Determine content type from object key
    let contentType = 'application/octet-stream';
    if (objectKey.endsWith('.jpg') || objectKey.endsWith('.jpeg')) contentType = 'image/jpeg';
    else if (objectKey.endsWith('.png')) contentType = 'image/png';
    else if (objectKey.endsWith('.webp')) contentType = 'image/webp';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/storage/read/[objectKey]',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Storage read failed',
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return NextResponse.json({ error: 'Read failed' }, { status: 500 });
  }
}
