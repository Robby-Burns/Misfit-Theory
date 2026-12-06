import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { issueSessionIdentity, type ActorRole, type SessionIdentity } from './session-context';
import type { SessionRecord, SessionRepository } from '../db/repositories/sessions';

export type { ActorRole, SessionIdentity } from './session-context';
export { isSessionIdentity } from './session-context';

const DEFAULT_SESSION_TTL_MS = 1000 * 60 * 60 * 12;

export interface CreateChildSessionInput {
  familyId: string;
  childId: string;
  childPin: string;
  now: Date;
}

export interface SwitchChildSessionInput {
  currentToken: string;
  targetChildId: string;
  targetChildPin: string;
  now: Date;
}

export interface ResolveSessionInput {
  token: string;
  now: Date;
}

export interface SessionService {
  createChildSession(
    input: CreateChildSessionInput
  ): Promise<{ token: string; session: SessionIdentity }>;
  switchChildSession(
    input: SwitchChildSessionInput
  ): Promise<{ token: string; session: SessionIdentity }>;
  resolveSession(input: ResolveSessionInput): Promise<SessionIdentity | null>;
}

export interface SessionServiceDeps {
  tokenFactory?: () => string;
  sessionTtlMs?: number;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function defaultTokenFactory(): string {
  return randomBytes(32).toString('base64url');
}

function toIdentity(record: SessionRecord): SessionIdentity {
  return issueSessionIdentity({
    sessionId: record.id,
    familyId: record.familyId,
    childId: record.childId,
    actorRole: record.actorRole,
  });
}

function computeExpiry(now: Date, ttlMs: number): Date {
  return new Date(now.getTime() + ttlMs);
}

function verifyPin(pin: string, encodedHash: string | null): boolean {
  if (!encodedHash) return false;
  const parts = encodedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, digestHex] = parts;
  if (!salt || !digestHex || digestHex.length % 2 !== 0) return false;

  let expected: Buffer;
  try {
    expected = Buffer.from(digestHex, 'hex');
  } catch {
    return false;
  }
  if (expected.length === 0) return false;

  const actual = scryptSync(pin, salt, expected.length);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function assertValidNow(now: Date): void {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new Error('invalid session time');
  }
}

export function createSessionService(
  repository: SessionRepository,
  deps: SessionServiceDeps = {}
): SessionService {
  const tokenFactory = deps.tokenFactory ?? defaultTokenFactory;
  const sessionTtlMs = deps.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS;

  return {
    async createChildSession(input) {
      assertValidNow(input.now);
      const child = await repository.findActiveChildProfile(input.familyId, input.childId);
      if (!child || !child.pinHash || !verifyPin(input.childPin, child.pinHash)) {
        throw new Error('invalid child credentials');
      }

      const token = tokenFactory();
      const session = await repository.createSession({
        familyId: input.familyId,
        childId: input.childId,
        actorRole: 'Child_Learner',
        tokenHash: hashToken(token),
        verifiedPinHash: child.pinHash,
        expiresAt: computeExpiry(input.now, sessionTtlMs),
        now: input.now,
      });

      return { token, session: toIdentity(session) };
    },

    async switchChildSession(input) {
      assertValidNow(input.now);
      const currentTokenHash = hashToken(input.currentToken);
      const current = await repository.findActiveSessionByTokenHash(currentTokenHash, input.now);
      if (!current || current.actorRole !== 'Child_Learner' || !current.childId) {
        throw new Error('invalid session');
      }

      const target = await repository.findActiveChildProfile(current.familyId, input.targetChildId);
      if (!target || !target.pinHash || !verifyPin(input.targetChildPin, target.pinHash)) {
        throw new Error('invalid child credentials');
      }

      const token = tokenFactory();
      const rotated = await repository.rotateChildSession({
        currentTokenHash,
        targetChildId: input.targetChildId,
        targetPinHash: target.pinHash,
        newTokenHash: hashToken(token),
        now: input.now,
        expiresAt: computeExpiry(input.now, sessionTtlMs),
      });
      if (!rotated) {
        throw new Error('session rotation failed');
      }

      return { token, session: toIdentity(rotated) };
    },

    async resolveSession(input) {
      assertValidNow(input.now);
      const session = await repository.findActiveSessionByTokenHash(
        hashToken(input.token),
        input.now
      );
      return session ? toIdentity(session) : null;
    },
  };
}
