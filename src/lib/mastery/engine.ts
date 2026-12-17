/**
 * Central Mastery Engine (S-1.5)
 * 
 * Deterministic mastery state transitions:
 * - States: unseen → developing → needs_review → mastered
 * - Assignment completion, activity performance, concept mastery update independently
 * - Worksheet completion with hints → developing (never mastered)
 * - mastered requires: independent accuracy + zero active misconceptions + passing TRANSFER_CHECK
 */

import type { QueryClient } from '../db/query-client';
import { logger, generateRequestId, hashChildId, type StructuredLogger } from '../logger';
import type { TransferCheckValidator } from '../tutor/state-machine';

export type MasteryStatus = 'unseen' | 'developing' | 'needs_review' | 'mastered' | 'maintenance';

export interface MasteryRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string;
  status: MasteryStatus;
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
  nextReviewAt: Date | null;
  lastEvidenceAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MasteryEvidenceRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string;
  conceptMasteryId: string | null;
  evidenceType: 'assignment_completion' | 'activity_performance' | 'transfer_check' | 'worksheet_completion';
  isCorrect: boolean | null;
  sourceType: string | null;
  sourceId: string | null;
  transferCheckPassed: boolean | null;
  delayedRetrievalAt: Date | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface MisconceptionLogRecord {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string;
  misconceptionCode: string;
  description: string | null;
  occurrenceCount: number;
  active: boolean;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MasteryUpdateInput {
  familyId: string;
  childId: string;
  conceptId: string;
  evidenceType: 'assignment_completion' | 'activity_performance' | 'transfer_check' | 'worksheet_completion';
  isCorrect: boolean | null;
  hintsUsed: number;
  sourceType?: string;
  sourceId?: string;
  transferCheckPassed?: boolean;
  metadata?: Record<string, unknown>;
  now: Date;
}

export interface MasteryTransitionResult {
  previousStatus: MasteryStatus;
  newStatus: MasteryStatus;
  confidence: number;
  independentAccuracy: number | null;
  hintReliance: number | null;
  reasons: string[];
  evidenceId: string;
}

/**
 * Mastery Engine - deterministic state transitions based on evidence
 */
export class MasteryEngine {
  private db: QueryClient;
  private transferValidator: TransferCheckValidator;
  private childLogger: StructuredLogger;

  constructor(db: QueryClient, transferValidator: TransferCheckValidator) {
    this.db = db;
    this.transferValidator = transferValidator;
    this.childLogger = logger;
  }

  /**
   * Process mastery evidence and update concept mastery state
   * This is the main entry point - called from assignment completion, activity performance, etc.
   */
  async processEvidence(input: MasteryUpdateInput): Promise<MasteryTransitionResult> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    // Get or create mastery record
    let mastery = await this.getOrCreateMastery(input.familyId, input.childId, input.conceptId);
    const previousStatus = mastery.status;

    // Create idempotent evidence record
    const idempotencyKey = this.generateIdempotencyKey(input);
    const evidence = await this.createEvidenceRecord(input, idempotencyKey, mastery.id, requestId);
    
    // If evidence already existed (idempotent), return current state without changes
    if (evidence.idempotentHit) {
      return {
        previousStatus: mastery.status,
        newStatus: mastery.status,
        confidence: mastery.confidence ?? 0,
        independentAccuracy: mastery.independentAccuracy,
        hintReliance: mastery.hintReliance,
        reasons: ['Idempotent evidence - no state change'],
        evidenceId: evidence.id,
      };
    }

    // Check for active misconceptions
    const activeMisconceptions = await this.getActiveMisconceptions(input.familyId, input.childId, input.conceptId);
    const hasActiveMisconceptions = activeMisconceptions.length > 0;

    // Calculate new metrics
    const { independentAccuracy, hintReliance, confidence } = this.calculateMetrics(
      mastery,
      input,
      hasActiveMisconceptions
    );

    // Determine new status based on evidence and rules
    const { newStatus, reasons } = this.determineStatus(
      mastery.status,
      input,
      independentAccuracy,
      hintReliance,
      hasActiveMisconceptions,
      confidence
    );

    // Update mastery record
    if (newStatus !== mastery.status || 
        mastery.independentAccuracy !== independentAccuracy ||
        mastery.hintReliance !== hintReliance ||
        mastery.confidence !== confidence) {
      
      mastery = await this.updateMasteryRecord(mastery.id, {
        status: newStatus,
        independentAccuracy,
        hintReliance,
        confidence,
        lastEvidenceAt: input.now,
        nextReviewAt: this.calculateNextReview(newStatus, input.now),
        updatedAt: input.now,
      });

      // Log mastery state change (audit + telemetry)
      this.childLogger.audit({
        family_id: input.familyId,
        child_id: input.childId,
        actor_role: 'System_Internal',
        action: 'mastery_state_transition',
        entity_type: 'concept_mastery',
        entity_id: mastery.id,
        metadata: {
          previous_status: previousStatus,
          new_status: newStatus,
          concept_id: input.conceptId,
          evidence_type: input.evidenceType,
          independent_accuracy: independentAccuracy,
          hint_reliance: hintReliance,
          confidence,
          reasons,
        },
      });

      this.childLogger.telemetry({
        event_name: 'mastery_state_changed',
        family_id: input.familyId,
        child_id_hash: hashChildId(input.childId),
        request_id: requestId,
        event_payload: {
          concept_id: input.conceptId,
          previous_status: previousStatus,
          new_status: newStatus,
          confidence,
          evidence_type: input.evidenceType,
          reasons,
        },
      });
    }

    this.childLogger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: input.familyId,
      actor_role: 'System_Internal',
      child_id_hash: hashChildId(input.childId),
      route_or_job: 'processEvidence',
      latency_ms: Date.now() - startTime,
      message: `Mastery evidence processed: ${previousStatus} → ${newStatus}`,
    });

    return {
      previousStatus,
      newStatus,
      confidence,
      independentAccuracy,
      hintReliance,
      reasons,
      evidenceId: evidence.id,
    };
  }

  /**
   * Get or create mastery record for a concept
   */
  async getOrCreateMastery(familyId: string, childId: string, conceptId: string): Promise<MasteryRecord> {
    const existing = await this.getMastery(familyId, childId, conceptId);
    if (existing) return existing;

    const now = new Date();

    const result = await this.db.query<MasteryRecord>(
      `insert into concept_mastery (family_id, child_id, concept_id, status, created_at, updated_at)
       values ($1, $2, $3, 'unseen', $4, $4)
       returning id, family_id, child_id, concept_id, status, independent_accuracy, hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at`,
      [familyId, childId, conceptId, now]
    );

    const row = result.rows[0];
    if (!row) throw new Error('Failed to create mastery record');

    return this.mapMasteryRow(row as unknown as Record<string, unknown>);
  }

  /**
   * Get mastery record
   */
  async getMastery(familyId: string, childId: string, conceptId: string): Promise<MasteryRecord | null> {
    const result = await this.db.query<MasteryRecord>(
      `select id, family_id, child_id, concept_id, status, independent_accuracy, hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at
       from concept_mastery
       where family_id = $1 and child_id = $2 and concept_id = $3`,
      [familyId, childId, conceptId]
    );

    if (result.rows.length === 0) return null;
    return this.mapMasteryRow(result.rows[0] as unknown as Record<string, unknown>);
  }

  /**
   * Create evidence record with idempotency key
   */
  private async createEvidenceRecord(
    input: MasteryUpdateInput,
    idempotencyKey: string,
    masteryId: string,
    _requestId: string
  ): Promise<{ id: string; idempotentHit: boolean }> {
    // Try to insert with idempotency key - will fail if duplicate
    const result = await this.db.query<{ id: string }>(
      `insert into mastery_evidence (
         family_id, child_id, concept_id, concept_mastery_id, evidence_type, is_correct,
         source_type, source_id, transfer_check_passed, metadata, created_at, idempotency_key
       )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       on conflict (family_id, child_id, concept_id, idempotency_key) do nothing
       returning id`,
      [
        input.familyId,
        input.childId,
        input.conceptId,
        masteryId,
        input.evidenceType,
        input.isCorrect,
        input.sourceType ?? null,
        input.sourceId ?? null,
        input.transferCheckPassed ?? null,
        JSON.stringify(input.metadata ?? {}),
        input.now,
        idempotencyKey,
      ]
    );

    // If no row returned, check if it already exists (idempotent hit)
    if (result.rows.length === 0) {
      const existing = await this.db.query<{ id: string }>(
        `select id from mastery_evidence
         where family_id = $1 and child_id = $2 and concept_id = $3
         and idempotency_key = $4`,
        [input.familyId, input.childId, input.conceptId, idempotencyKey]
      );
      return { id: existing.rows[0]?.id ?? '', idempotentHit: true };
    }

    return { id: result.rows[0].id, idempotentHit: false };
  }

  /**
   * Generate idempotency key for evidence
   */
  private generateIdempotencyKey(input: MasteryUpdateInput): string {
    // Key includes: concept, evidence type, source, and correctness to prevent duplicate increments
    const sourcePart = input.sourceId ? `${input.sourceType}:${input.sourceId}` : 'none';
    const correctnessPart = input.isCorrect === null ? 'unknown' : input.isCorrect.toString();
    return `${input.conceptId}:${input.evidenceType}:${sourcePart}:${correctnessPart}:${input.hintsUsed}`;
  }

  /**
   * Calculate updated metrics based on new evidence
   */
  private calculateMetrics(
    mastery: MasteryRecord,
    input: MasteryUpdateInput,
    hasActiveMisconceptions: boolean
  ): { independentAccuracy: number | null; hintReliance: number | null; confidence: number } {
    // Get all evidence for this concept
    
    // For now, calculate based on current evidence + new input
    // In practice, this would aggregate from mastery_evidence table
    let totalAttempts = 0;
    let correctAttempts = 0;
    let hintedAttempts = 0;

    // This is a simplified calculation - in production would query mastery_evidence
    if (input.isCorrect !== null) {
      totalAttempts = 1;
      correctAttempts = input.isCorrect ? 1 : 0;
      hintedAttempts = input.hintsUsed > 0 ? 1 : 0;
    }

    // Use existing mastery as baseline
    const baseAccuracy = mastery.independentAccuracy ?? 0;
    const baseHintReliance = mastery.hintReliance ?? 0;

    // Weighted update (new evidence has 30% weight)
    const weight = 0.3;
    const newAccuracy = totalAttempts > 0 
      ? baseAccuracy * (1 - weight) + (correctAttempts / totalAttempts) * weight
      : baseAccuracy;
    
    const newHintReliance = totalAttempts > 0
      ? baseHintReliance * (1 - weight) + (hintedAttempts / totalAttempts) * weight
      : baseHintReliance;

    // Confidence calculation
    // Base confidence from accuracy, penalized by hint reliance and misconceptions
    let confidence = newAccuracy * 100; // 0-100 scale
    confidence *= (1 - newHintReliance * 0.3); // Up to 30% penalty for hints
    if (hasActiveMisconceptions) confidence *= 0.7; // 30% penalty for active misconceptions
    confidence = Math.max(0, Math.min(100, confidence));

    return {
      independentAccuracy: totalAttempts > 0 ? newAccuracy : mastery.independentAccuracy,
      hintReliance: totalAttempts > 0 ? newHintReliance : mastery.hintReliance,
      confidence: Math.round(confidence * 100) / 100,
    };
  }

  /**
   * Get recent evidence for metric calculation (placeholder - would query DB)
   */
  private getRecentEvidence(_familyId: string, _childId: string, _conceptId: string): MasteryEvidenceRecord[] {
    // TODO: Implement actual DB query when needed
    return [];
  }

  /**
   * Determine new mastery status based on rules
   */
  private determineStatus(
    currentStatus: MasteryStatus,
    input: MasteryUpdateInput,
    independentAccuracy: number | null,
    hintReliance: number | null,
    hasActiveMisconceptions: boolean,
    confidence: number
  ): { newStatus: MasteryStatus; reasons: string[] } {
    const reasons: string[] = [];
    let newStatus = currentStatus;

    // Rule 1: Assignment completion and activity performance update independently
    // They provide evidence but don't directly set status

    // Rule 2: Worksheet completion with hints → developing (never mastered)
    if (input.evidenceType === 'worksheet_completion' && input.hintsUsed > 0) {
      if (currentStatus === 'unseen' || currentStatus === 'developing') {
        newStatus = 'developing';
        reasons.push('Worksheet completed with hints - developing');
      }
      // Never allow direct jump to mastered from worksheet with hints
      return { newStatus, reasons };
    }

    // Rule 3: Transfer check passed - can advance toward mastered
    if (input.evidenceType === 'transfer_check' && input.transferCheckPassed === true) {
      reasons.push('Transfer check passed');
      
      // Can advance from developing → needs_review → mastered
      if (currentStatus === 'developing') {
        newStatus = 'needs_review';
        reasons.push('Advanced to needs_review after transfer check');
      } else if (currentStatus === 'needs_review') {
        // Check if ready for mastered
        if (this.canAchieveMastered(independentAccuracy, hintReliance, hasActiveMisconceptions, confidence)) {
          newStatus = 'mastered';
          reasons.push('Achieved mastered: independent accuracy + no misconceptions + transfer check');
        } else {
          reasons.push('Transfer check passed but not yet ready for mastered');
        }
      } else if (currentStatus === 'unseen') {
        newStatus = 'developing';
        reasons.push('First transfer check passed - developing');
      }
      return { newStatus, reasons };
    }

    // Rule 4: Activity performance with independent correct answers
    if (input.evidenceType === 'activity_performance' && input.isCorrect === true && input.hintsUsed === 0) {
      reasons.push('Independent correct answer');
      
      if (currentStatus === 'unseen') {
        newStatus = 'developing';
        reasons.push('First independent success - developing');
      } else if (currentStatus === 'developing' && confidence >= 70) {
        newStatus = 'needs_review';
        reasons.push('Consistent independent accuracy - needs_review');
      }
      return { newStatus, reasons };
    }

    // Rule 5: Misconceptions cause downgrade
    if (hasActiveMisconceptions) {
      if (currentStatus === 'mastered') {
        newStatus = 'needs_review';
        reasons.push('Active misconceptions detected - downgraded to needs_review');
      } else if (currentStatus === 'needs_review') {
        newStatus = 'developing';
        reasons.push('Active misconceptions - downgraded to developing');
      }
      return { newStatus, reasons };
    }

    // Rule 6: Assignment completion - evidence only
    if (input.evidenceType === 'assignment_completion') {
      reasons.push('Assignment completed - evidence recorded');
      if (currentStatus === 'unseen') {
        newStatus = 'developing';
        reasons.push('First assignment - developing');
      }
      return { newStatus, reasons };
    }

    return { newStatus, reasons };
  }

  /**
   * Check if all conditions for mastered are met
   */
  private canAchieveMastered(
    independentAccuracy: number | null,
    hintReliance: number | null,
    hasActiveMisconceptions: boolean,
    confidence: number
  ): boolean {
    // Requirements for mastered:
    // 1. Independent accuracy >= 80%
    // 2. Hint reliance <= 20%
    // 3. Zero active misconceptions
    // 4. Confidence >= 80%
    // 5. Has passed transfer check (handled by caller)
    
    if (hasActiveMisconceptions) return false;
    if (independentAccuracy === null || independentAccuracy < 0.8) return false;
    if (hintReliance !== null && hintReliance > 0.2) return false;
    if (confidence < 80) return false;
    
    return true;
  }

  /**
   * Calculate next review date based on status
   */
  private calculateNextReview(status: MasteryStatus, now: Date): Date | null {
    const intervals: Record<MasteryStatus, number> = {
      unseen: 1,
      developing: 3,
      needs_review: 1,
      mastered: 7,
      maintenance: 14,
    };

    const days = intervals[status];
    const nextReview = new Date(now);
    nextReview.setDate(nextReview.getDate() + days);
    return nextReview;
  }

  /**
   * Get active misconceptions for a concept
   */
  async getActiveMisconceptions(familyId: string, childId: string, conceptId: string): Promise<MisconceptionLogRecord[]> {
    const result = await this.db.query<MisconceptionLogRecord>(
      `select id, family_id, child_id, concept_id, misconception_code, description, occurrence_count, active, resolved_at, created_at, updated_at
       from misconception_logs
       where family_id = $1 and child_id = $2 and concept_id = $3 and active = true`,
      [familyId, childId, conceptId]
    );

    return result.rows.map((row) => this.mapMisconceptionRow(row as unknown as Record<string, unknown>));
  }

  /**
   * Update mastery record
   */
  private async updateMasteryRecord(id: string, updates: Partial<MasteryRecord>): Promise<MasteryRecord> {
    const setClauses: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (updates.status !== undefined) {
      setClauses.push(`status = $${paramIndex++}`);
      params.push(updates.status);
    }
    if (updates.independentAccuracy !== undefined) {
      setClauses.push(`independent_accuracy = $${paramIndex++}`);
      params.push(updates.independentAccuracy);
    }
    if (updates.hintReliance !== undefined) {
      setClauses.push(`hint_reliance = $${paramIndex++}`);
      params.push(updates.hintReliance);
    }
    if (updates.confidence !== undefined) {
      setClauses.push(`confidence = $${paramIndex++}`);
      params.push(updates.confidence);
    }
    if (updates.nextReviewAt !== undefined) {
      setClauses.push(`next_review_at = $${paramIndex++}`);
      params.push(updates.nextReviewAt);
    }
    if (updates.lastEvidenceAt !== undefined) {
      setClauses.push(`last_evidence_at = $${paramIndex++}`);
      params.push(updates.lastEvidenceAt);
    }
    if (updates.updatedAt !== undefined) {
      setClauses.push(`updated_at = $${paramIndex++}`);
      params.push(updates.updatedAt);
    }

    if (setClauses.length === 0) {
      return this.getMasteryById(id) as Promise<MasteryRecord>;
    }

    params.push(id);

    const result = await this.db.query<MasteryRecord>(
      `update concept_mastery
       set ${setClauses.join(', ')}
       where id = $${paramIndex}
       returning id, family_id, child_id, concept_id, status, independent_accuracy, hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at`,
      params
    );

    const row = result.rows[0];
    if (!row) throw new Error('Failed to update mastery record');
    return this.mapMasteryRow(row as unknown as Record<string, unknown>);
  }

  /**
   * Get mastery by ID
   */
  async getMasteryById(id: string): Promise<MasteryRecord | null> {
    const result = await this.db.query<MasteryRecord>(
      `select id, family_id, child_id, concept_id, status, independent_accuracy, hint_reliance, confidence, next_review_at, last_evidence_at, created_at, updated_at
       from concept_mastery
       where id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;
    return this.mapMasteryRow(result.rows[0] as unknown as Record<string, unknown>);
  }

  /**
   * Map database row to MasteryRecord
   */
  private mapMasteryRow(row: Record<string, unknown>): MasteryRecord {
    return {
      id: row.id as string,
      familyId: row.family_id as string,
      childId: row.child_id as string,
      conceptId: row.concept_id as string,
      status: row.status as MasteryStatus,
      independentAccuracy: row.independent_accuracy as number | null,
      hintReliance: row.hint_reliance as number | null,
      confidence: row.confidence as number | null,
      nextReviewAt: row.next_review_at ? new Date(row.next_review_at as string | Date) : null,
      lastEvidenceAt: row.last_evidence_at ? new Date(row.last_evidence_at as string | Date) : null,
      createdAt: new Date(row.created_at as string | Date),
      updatedAt: new Date(row.update_at as string | Date),
    };
  }

  /**
   * Map database row to MisconceptionLogRecord
   */
  private mapMisconceptionRow(row: Record<string, unknown>): MisconceptionLogRecord {
    return {
      id: row.id as string,
      familyId: row.family_id as string,
      childId: row.child_id as string,
      conceptId: row.concept_id as string,
      misconceptionCode: row.misconception_code as string,
      description: row.description as string | null,
      occurrenceCount: row.occurrence_count as number,
      active: row.active as boolean,
      resolvedAt: row.resolved_at ? new Date(row.resolved_at as string | Date) : null,
      createdAt: new Date(row.created_at as string | Date),
      updatedAt: new Date(row.updated_at as string | Date),
    };
  }
}

/**
 * Factory function to create MasteryEngine with dependencies
 */
export function createMasteryEngine(db: QueryClient, transferValidator: TransferCheckValidator): MasteryEngine {
  return new MasteryEngine(db, transferValidator);
}
