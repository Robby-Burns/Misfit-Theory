const SESSION_IDENTITY_BRAND: unique symbol = Symbol('misfit.sessionIdentity');

export type ActorRole = 'Parent_Admin' | 'Child_Learner';

export interface SessionIdentity {
  sessionId: string;
  familyId: string;
  childId: string | null;
  actorRole: ActorRole;
}

interface BrandedSessionIdentity extends SessionIdentity {
  readonly [SESSION_IDENTITY_BRAND]: true;
}

export function issueSessionIdentity(identity: SessionIdentity): SessionIdentity {
  const issued = {
    sessionId: identity.sessionId,
    familyId: identity.familyId,
    childId: identity.childId,
    actorRole: identity.actorRole,
  } as BrandedSessionIdentity;

  Object.defineProperty(issued, SESSION_IDENTITY_BRAND, {
    value: true,
    enumerable: false,
    writable: false,
    configurable: false,
  });

  return Object.freeze(issued);
}

export function isSessionIdentity(value: unknown): value is SessionIdentity {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<PropertyKey, unknown>;
  if (record[SESSION_IDENTITY_BRAND] !== true) return false;

  return (
    typeof record.sessionId === 'string' &&
    typeof record.familyId === 'string' &&
    (record.childId === null || typeof record.childId === 'string') &&
    (record.actorRole === 'Parent_Admin' || record.actorRole === 'Child_Learner')
  );
}
