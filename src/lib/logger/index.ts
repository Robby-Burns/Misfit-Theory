/**
 * Structured Logger & Audit Log Foundation (SPEC-001 §13, §15, D-014)
 *
 * - Structured JSON logs with required fields
 * - child_id hashed/scoped as specified
 * - No raw PII, tokens, raw worksheet images, or learning content in logs
 * - Immutable audit logs for security violations, parent exports/deletions, mastery transitions, economy transactions
 */

import { createHash } from 'node:crypto';

/**
 * Standard log fields required by SPEC-001 §15.
 */
export interface BaseLogFields {
  request_id: string;
  timestamp: string; // ISO 8601
  family_id: string | null;
  actor_role:
    | 'Parent_Admin'
    | 'Child_Learner'
    | 'System_Internal'
    | 'Verification_Service'
    | 'AI_Orchestrator'
    | null;
  child_id_hash: string | null; // Hashed/scoped child_id, never raw
  route_or_job: string;
  latency_ms: number;
  ai_provider_model?: string;
  tutor_state?: string;
  verifier_type?: string;
  error_class?: string;
}

/**
 * Product telemetry event names (SPEC-001 §15).
 */
export type TelemetryEventName =
  | 'homework_uploaded'
  | 'ocr_gate_confirmed'
  | 'problem_attempted'
  | 'hint_escalated'
  | 'parallel_example_shown'
  | 'transfer_check_passed'
  | 'mastery_state_changed'
  | 'protege_session_completed'
  | 'mode_selected'
  | 'preset_customized'
  | 'coins_awarded';

/**
 * Product telemetry event payload.
 */
export interface TelemetryEventPayload {
  event_name: TelemetryEventName;
  family_id: string;
  child_id_hash: string;
  request_id: string;
  event_payload: Record<string, unknown>;
  timestamp: string;
}

/**
 * Audit log action types (SPEC-001 §13).
 */
export type AuditAction =
  | 'security_violation_403'
  | 'parent_data_export'
  | 'parent_data_delete'
  | 'mastery_state_transition'
  | 'economy_transaction'
  | 'grade_promotion_archive'
  | 'session_created'
  | 'session_rotated'
  | 'session_revoked'
  | 'parent_elevated';

/**
 * Audit log entry.
 */
export interface AuditLogEntry {
  id: string;
  family_id: string | null;
  child_id: string | null;
  actor_role: string | null;
  action: AuditAction;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

/**
 * Hash a child_id for logging (never log raw child_id).
 */
export function hashChildId(childId: string, salt?: string): string {
  const hashInput = salt ? `${childId}:${salt}` : childId;
  return createHash('sha256').update(hashInput).digest('hex').slice(0, 16);
}

/**
 * Generate a request ID.
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Structured logger interface.
 */
export interface StructuredLogger {
  info(fields: BaseLogFields & { message: string }): void;
  warn(fields: BaseLogFields & { message: string }): void;
  error(fields: BaseLogFields & { message: string; error?: Error }): void;
  audit(entry: Omit<AuditLogEntry, 'id' | 'created_at'>): void;
  telemetry(event: Omit<TelemetryEventPayload, 'timestamp'>): void;
}

/**
 * Console-based structured logger for local development.
 * In production, this would write to a log aggregation service.
 */
export function createConsoleLogger(): StructuredLogger {
  const salt = process.env.LOG_CHILD_ID_SALT ?? 'misfit-theory-log-salt';

  function baseFields(overrides: Partial<BaseLogFields> = {}): BaseLogFields {
    return {
      request_id: overrides.request_id ?? generateRequestId(),
      timestamp: new Date().toISOString(),
      family_id: overrides.family_id ?? null,
      actor_role: overrides.actor_role ?? null,
      child_id_hash: overrides.child_id_hash ? hashChildId(overrides.child_id_hash, salt) : null,
      route_or_job: overrides.route_or_job ?? 'unknown',
      latency_ms: overrides.latency_ms ?? 0,
      ai_provider_model: overrides.ai_provider_model,
      tutor_state: overrides.tutor_state,
      verifier_type: overrides.verifier_type,
      error_class: overrides.error_class,
    };
  }

  function log(
    level: 'info' | 'warn' | 'error',
    fields: BaseLogFields & { message: string; error?: Error }
  ) {
    const { message, error, ...rest } = fields;
    const entry = {
      level,
      message,
      ...rest,
      ...(error ? { error: { name: error.name, message: error.message, stack: error.stack } } : {}),
    };
    console[level](JSON.stringify(entry));
  }

  return {
    info(fields) {
      log('info', fields);
    },
    warn(fields) {
      log('warn', fields);
    },
    error(fields) {
      log('error', fields);
    },

    audit(entry) {
      const auditEntry: AuditLogEntry = {
        id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        created_at: new Date().toISOString(),
        ...entry,
      };
      console.info(JSON.stringify({ ...auditEntry, type: 'audit' }));
    },

    telemetry(event) {
      const telemetryEntry: TelemetryEventPayload = {
        ...event,
        timestamp: new Date().toISOString(),
      };
      console.info(JSON.stringify({ ...telemetryEntry, type: 'telemetry' }));
    },
  };
}

/**
 * Default logger instance.
 */
export const logger = createConsoleLogger();

/**
 * Helper to create a child logger with bound context.
 */
export function createChildLogger(context: Partial<BaseLogFields>): StructuredLogger {
  const base = createConsoleLogger();
  return {
    info(fields) {
      base.info({ ...context, ...fields });
    },
    warn(fields) {
      base.warn({ ...context, ...fields });
    },
    error(fields) {
      base.error({ ...context, ...fields });
    },
    audit(entry) {
      base.audit({ ...context, ...entry } as Omit<AuditLogEntry, 'id' | 'created_at'>);
    },
    telemetry(event) {
      base.telemetry({ ...context, ...event } as Omit<TelemetryEventPayload, 'timestamp'>);
    },
  };
}
