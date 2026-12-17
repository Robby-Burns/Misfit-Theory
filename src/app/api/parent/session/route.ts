/**
 * Parent Session Check — GET /api/parent/session
 * Returns parent elevation status
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/init';
import { createSessionRepository } from '@/lib/db/repositories/sessions';
import { createHash } from 'node:crypto';

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const parentCookie = cookieHeader
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith('parent_session='));
    const token = parentCookie?.split('=')[1];

    if (!token) {
      return NextResponse.json({ parentElevated: false }, { status: 403 });
    }

    const db = await getDb();
    const sessionRepository = createSessionRepository(db);

    const tokenHash = hashToken(token);
    const session = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());

    if (!session || session.actorRole !== 'Parent_Admin' || !session.parentElevated) {
      return NextResponse.json({ parentElevated: false }, { status: 403 });
    }

    return NextResponse.json({
      parentElevated: true,
      familyId: session.familyId,
      sessionId: session.id,
    });
  } catch {
    return NextResponse.json({ parentElevated: false }, { status: 403 });
  }
}
