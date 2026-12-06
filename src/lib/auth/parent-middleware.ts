/**
 * Parent Admin Middleware (SPEC-001 §13, D-016, D-024)
 * 
 * Verifies server-issued Parent_Admin elevation for /parent and /api/parent/* routes.
 * Child_Learner sessions receive 403.
 */

import type { NextRequest} from "next/server";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createSessionRepository } from "@/lib/db/repositories/sessions";
import { logger } from "@/lib/logger";

// In-memory PGlite for local development (replace with real DB connection in production)
let dbInstance: { 
  query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>;
  transaction: <T>(fn: (tx: { query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }> }) => Promise<T>) => Promise<T>;
} | null = null;

async function getDb(): Promise<{
  query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>;
  transaction: <T>(fn: (tx: { query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }> }) => Promise<T>) => Promise<T>;
}> {
  if (!dbInstance) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { readFile } = await import("node:fs/promises");
    const { fileURLToPath } = await import("node:url");
    const path = fileURLToPath(new URL("@/lib/db/schema.sql", import.meta.url));
    const schemaSql = await readFile(path, "utf8");
    
    const pg = await PGlite.create();
    await pg.exec(schemaSql);
    
    dbInstance = {
      async query<T = Record<string, unknown>>(sql: string, params?: unknown[]) {
        return pg.query<T>(sql, params);
      },
      async transaction<T>(fn: (tx: typeof pg) => Promise<T>) {
        return fn(pg);
      },
    };
  }
  return dbInstance;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export interface ParentSession {
  sessionId: string;
  familyId: string;
  parentElevated: boolean;
}

export async function verifyParentElevation(request: NextRequest): Promise<ParentSession | null> {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();
  
  // Check for parent session cookie
  const parentToken = request.cookies.get("parent_session")?.value;
  
  if (!parentToken) {
    logger.warn({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: "Child_Learner",
      child_id_hash: null,
      route_or_job: request.nextUrl.pathname,
      latency_ms: Date.now() - startTime,
      error_class: "authorization_failed",
      message: "No parent session cookie",
    });
    return null;
  }
  
  try {
    const db = await getDb();
    const sessionRepository = createSessionRepository(db);
    
    const tokenHash = hashToken(parentToken);
    const session = await sessionRepository.findActiveSessionByTokenHash(tokenHash, new Date());
    
    if (!session || session.actorRole !== "Parent_Admin" || !session.parentElevated) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: session?.familyId ?? null,
        actor_role: session?.actorRole ?? null,
        child_id_hash: null,
        route_or_job: request.nextUrl.pathname,
        latency_ms: Date.now() - startTime,
        error_class: "authorization_failed",
        message: "Invalid or non-elevated parent session",
      });
      return null;
    }
    
    return {
      sessionId: session.id,
      familyId: session.familyId,
      parentElevated: session.parentElevated,
    };
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: request.nextUrl.pathname,
      latency_ms: Date.now() - startTime,
      error_class: "internal_error",
      message: "Parent elevation verification failed",
      error: error instanceof Error ? error : new Error(String(error)),
    });
    return null;
  }
}

export function createParentGuard() {
  return async function parentGuard(request: NextRequest): Promise<NextResponse | ParentSession> {
    const parentSession = await verifyParentElevation(request);
    
    if (!parentSession) {
      return NextResponse.json(
        { error: "Forbidden: Parent Admin elevation required" },
        { status: 403 }
      );
    }
    
    return parentSession;
  };
}
