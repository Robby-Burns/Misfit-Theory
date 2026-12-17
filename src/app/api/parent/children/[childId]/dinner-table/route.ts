/**
 * Parent Child Dinner Table — GET /api/parent/children/[childId]/dinner-table
 * Returns daily conversation starters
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

interface ConceptRow {
  id: string;
  canonical_name: string;
  subject: string;
}

const FALLBACK_PROMPTS = [
  { prompt: "Ask what question they wish they could investigate this week!", conceptId: null, conceptName: null },
  { prompt: "Ask them to show you the coolest thing they figured out recently!", conceptId: null, conceptName: null },
  { prompt: "Ask what math idea felt like a puzzle they enjoyed solving!", conceptId: null, conceptName: null },
];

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
        route_or_job: 'GET /api/parent/children/[childId]/dinner-table',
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

    // Get recent concepts the child has worked on
    const recentConceptsResult = await db.query<ConceptRow>(
      `select c.id, c.canonical_name, c.subject
       from concept_mastery cm
       join concepts c on c.id = cm.concept_id
       where cm.family_id = $1 and cm.child_id = $2 and cm.status in ('developing', 'proficient', 'mastered')
       order by cm.last_evidence_at desc nulls last
       limit 5`,
      [elevation.familyId, childId],
    );

    const prompts: Array<{ id: string; prompt: string; conceptId: string | null; conceptName: string | null; createdAt: string; acknowledged: boolean }> = [];

    // Generate prompts from recent concepts
    recentConceptsResult.rows.forEach((row, index) => {
      const templates = [
        `Ask ${child.displayName} how they figured out ${row.canonical_name.toLowerCase()} today!`,
        `Ask ${child.displayName} to show you their strategy for ${row.canonical_name.toLowerCase()}.`,
        `Ask ${child.displayName} what was tricky about ${row.canonical_name.toLowerCase()} and how they solved it.`,
      ];
      prompts.push({
        id: `prompt-${row.id}-${index}`,
        prompt: templates[index % templates.length],
        conceptId: row.id,
        conceptName: row.canonical_name,
        createdAt: new Date().toISOString(),
        acknowledged: false,
      });
    });

    // Add fallback prompts if not enough
    while (prompts.length < 3) {
      const fallback = FALLBACK_PROMPTS[prompts.length % FALLBACK_PROMPTS.length];
      prompts.push({
        id: `fallback-${prompts.length}`,
        prompt: fallback.prompt.replace('they', child.displayName).replace('them', child.displayName),
        conceptId: fallback.conceptId,
        conceptName: fallback.conceptName,
        createdAt: new Date().toISOString(),
        acknowledged: false,
      });
    }

    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: elevation.familyId,
      actor_role: 'Parent_Admin',
      child_id_hash: hashToken(childId).slice(0, 8),
      route_or_job: 'GET /api/parent/children/[childId]/dinner-table',
      latency_ms: Date.now() - startTime,
      message: 'Dinner table prompts loaded',
    });

    return NextResponse.json({ prompts: prompts.slice(0, 3) });
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: 'GET /api/parent/children/[childId]/dinner-table',
      latency_ms: Date.now() - startTime,
      error_class: 'internal_error',
      message: 'Failed to load dinner table prompts',
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
