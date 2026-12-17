/**
 * Parent Child Representations — GET /api/parent/children/[childId]/representations
 * Returns per-concept helpful instructional representation notes (zero VARK labels)
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createChildProfileRepository } from '@/lib/db/repositories/child-profiles';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

async function verifyParentElevation(request: Request): Promise<{ familyId: string; sessionId: string } | null> {
  const cookieHeader = request.headers.get('cookie') || '';
  const parentCookie = cookieHeader
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith('parent_session='));
  const token = parentCookie?.split('=')[1];

  if (!token) return null;

  const db = await getDb();
  const sessionRepository = createSessionRepository(db);
  const tokenHash = hashToken(token);
  const session = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());

  if (!session || session.actorRole !== 'Parent_Admin' || !session.parentElevated) {
    return null;
  }

  return { familyId: session.familyId, sessionId: session.id };
}

interface EvidenceRow {
  concept_id: string;
  canonical_key: string;
  canonical_name: string;
  subject: string;
  grade_level: string;
  evidence_type: string;
  source_type: string | null;
  metadata: string | Record<string, unknown>;
  is_correct: boolean;
  created_at: Date | string;
}

export async function GET(request: Request, { params }: { params: Promise<{ childId: string }> }) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();
  const { childId } = await params;

  try {
    const elevation = await verifyParentElevation(request);
    if (!elevation) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: 'Child_Learner',
        child_id_hash: null,
        route_or_job: 'GET /api/parent/children/[childId]/representations',
        latency_ms: Date.now() - startTime,
        error_class: 'authorization_failed',
        message: 'Parent elevation required',
      });
      return NextResponse.json({ error: 'Forbidden: Parent Admin elevation required' }, { status: 403 });
    }

    const db = await getDb();
    const childProfileRepository = createChildProfileRepository(db);

    const child = await childProfileRepository.findById(elevation.familyId, childId);
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 });
    }

    // Get representation evidence from mastery_evidence with representation metadata
    const evidenceResult = await db.query<EvidenceRow>(
      `select c.id as concept_id, c.canonical_key, c.canonical_name, c.subject, c.grade_level,
              me.evidence_type, me.source_type, me.metadata, me.is_correct, me.created_at
       from mastery_evidence me
       join concepts c on c.id = me.concept_id
       where me.family_id = $1 and me.child_id = $2 and me.is_correct = true
       order by c.canonical_key asc, me.created_at desc`,
      [elevation.familyId, childId],
    );

    // Aggregate by concept
    const conceptMap = new Map<string, {
      conceptId: string;
      conceptName: string;
      subject: string;
      representations: Map<string, { type: string; description: string; count: number }>;
    }>();

    evidenceResult.rows.forEach(row => {
      if (!conceptMap.has(row.concept_id)) {
        conceptMap.set(row.concept_id, {
          conceptId: row.concept_id,
          conceptName: row.canonical_name,
          subject: row.subject,
          representations: new Map(),
        });
      }
      const entry = conceptMap.get(row.concept_id)!;
      const metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata;
      const repType = metadata?.representation_type || row.evidence_type || 'practice';
      const repDesc = metadata?.description || `${row.evidence_type} with ${row.source_type || 'standard'}`;

      const key = `${repType}:${repDesc}`;
      const existing = entry.representations.get(key) || { type: repType, description: repDesc, count: 0 };
      existing.count++;
      entry.representations.set(key, existing);
    });

    const notes = Array.from(conceptMap.values()).map(entry => ({
      conceptId: entry.conceptId,
      conceptName: entry.conceptName,
      subject: entry.subject,
      notes: `This learner responded well to ${Array.from(entry.representations.values()).map(r => r.description).slice(0, 3).join(', ')}.`,
      helpfulRepresentations: Array.from(entry.representations.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
        .map(r => ({
          type: r.type,
          description: r.description,
          evidenceCount: r.count,
        })),
    }));

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'GET /api/parent/children/[childId]/representations',
      latency_ms: Date.now() - startTime,
      message: 'Child representations loaded',
    });

    return NextResponse.json({ notes });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children/[childId]/representations',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load child representations',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
