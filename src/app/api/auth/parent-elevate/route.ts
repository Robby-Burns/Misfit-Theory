/**
 * Parent Admin Elevation Endpoint (SPEC-001 §13, D-016, D-024)
 * 
 * POST /api/auth/parent-elevate
 * Issues a distinct server-signed Parent_Admin session.
 * Child_Learner sessions receive 403 on /api/parent/* routes.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createSessionRepository } from "@/lib/db/repositories/sessions";
import { createFamilyRepository } from "@/lib/db/repositories/families";
import { getDb } from "@/lib/db/init";
import { logger } from "@/lib/logger";

function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function verifyPin(pin: string, encodedHash: string | null): boolean {
  if (!encodedHash) return false;
  const parts = encodedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, digestHex] = parts;
  if (!salt || !digestHex || digestHex.length % 2 !== 0) return false;
  
  let expected: Buffer;
  try {
    expected = Buffer.from(digestHex, "hex");
  } catch {
    return false;
  }
  if (expected.length === 0) return false;
  
  const actual = scryptSync(pin, salt, expected.length);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function POST(request: NextRequest) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { parentPin } = body as { parentPin?: string };
    
    if (!parentPin) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: null,
        child_id_hash: null,
        route_or_job: "POST /api/auth/parent-elevate",
        latency_ms: Date.now() - startTime,
        error_class: "validation_error",
        message: "Missing parent PIN",
      });
      
      return NextResponse.json(
        { error: "Parent PIN required" },
        { status: 400 }
      );
    }
    
    const db = await getDb();
    const sessionRepository = createSessionRepository(db);
    const familyRepository = createFamilyRepository(db);
    
    // Find family with matching parent PIN
    const families = await familyRepository.findAllWithParentPin();
    
    let familyId: string | null = null;
    for (const family of families) {
      if (family.parentPinHash && verifyPin(parentPin, family.parentPinHash)) {
        familyId = family.id;
        break;
      }
    }
    
    if (!familyId) {
      logger.warn({
        request_id: requestId,
        timestamp: new Date().toISOString(),
        family_id: null,
        actor_role: "Parent_Admin",
        child_id_hash: null,
        route_or_job: "POST /api/auth/parent-elevate",
        latency_ms: Date.now() - startTime,
        error_class: "authentication_failed",
        message: "Invalid parent PIN",
      });
      
      // Generic error - no existence leakage
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }
    
    // Create Parent_Admin session (no child_id, parent_elevated = true)
    const token = generateToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12 hours
    const now = new Date();
    
    const session = await sessionRepository.createParentSession({
      familyId,
      actorRole: "Parent_Admin",
      tokenHash,
      expiresAt,
      now,
    });
    
    logger.audit({
      family_id: familyId,
      child_id: null,
      actor_role: "Parent_Admin",
      action: "parent_elevated",
      entity_type: "session",
      entity_id: session.id,
      metadata: { request_id: requestId },
    });
    
    logger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: familyId,
      actor_role: "Parent_Admin",
      child_id_hash: null,
      route_or_job: "POST /api/auth/parent-elevate",
      latency_ms: Date.now() - startTime,
      message: "Parent elevation successful",
    });
    
    // Return token in secure httpOnly cookie
    const response = NextResponse.json({
      success: true,
      session: {
        sessionId: session.id,
        familyId: session.familyId,
        actorRole: session.actorRole,
        parentElevated: true,
      },
    });
    
    response.cookies.set("parent_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 12 * 60 * 60, // 12 hours
      path: "/",
    });
    
    return response;
    
  } catch (error) {
    logger.error({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: null,
      actor_role: null,
      child_id_hash: null,
      route_or_job: "POST /api/auth/parent-elevate",
      latency_ms: Date.now() - startTime,
      error_class: "internal_error",
      message: "Parent elevation failed",
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
