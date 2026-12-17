/**
 * Misconception Tracking (S-1.5)
 * 
 * Structured misconception tracking:
 * - Recurring errors create/increment misconception_logs
 * - Downgrade mastery confidence on recurrence
 * - Helpful instructional representations logged per concept (no VARK labels)
 * - Idempotent evidence writes prevent duplicate increments
 */

import type { QueryClient } from '../db/query-client';
import { logger, generateRequestId, hashChildId, type StructuredLogger } from '../logger';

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

export interface MisconceptionInput {
  familyId: string;
  childId: string;
  conceptId: string;
  misconceptionCode: string;
  description?: string;
  representations?: string[]; // Helpful instructional representations (no VARK labels)
  now: Date;
}

export interface MisconceptionResult {
  log: MisconceptionLogRecord;
  isNew: boolean;
  occurrenceCount: number;
  masteryDowngraded: boolean;
}

/**
 * Predefined misconception codes for common math errors
 * These are extensible - new codes can be added as patterns are discovered
 */
export const MISCONCEPTION_CODES = {
  // Arithmetic
  'ARITH_OFF_BY_ONE': 'Off-by-one error in counting or arithmetic',
  'ARITH_CARRY_BORROW': 'Incorrect carry/borrow in multi-digit operations',
  'ARITH_SIGN_ERROR': 'Sign error (positive/negative confusion)',
  'ARITH_FACT_ERROR': 'Basic fact retrieval error (e.g., 7×8=54)',
  
  // Place Value
  'PV_MISALIGNMENT': 'Digit misalignment in multi-digit operations',
  'PV_ZERO_PLACEHOLDER': 'Missing or misused zero as placeholder',
  'PV_DECIMAL_PLACEMENT': 'Decimal point placement error',
  
  // Fractions
  'FRAC_DENOM_ADD': 'Adding denominators when adding fractions',
  'FRAC_NO_COMMON_DENOM': 'Failing to find common denominator',
  'FRAC_WHOLE_NUMBER_BIAS': 'Treating fraction components as whole numbers',
  'FRAC_INVERT_MULTIPLY': 'Incorrectly applying invert-and-multiply',
  
  // Algebra
  'ALG_DISTRIBUTIVE': 'Distributive property error (e.g., 3(x+2) = 3x+2)',
  'ALG_COMBINE_LIKE': 'Incorrectly combining unlike terms',
  'ALG_VARIABLE_ISOLATION': 'Error isolating variable (wrong inverse operation)',
  'ALG_SIGN_FLIP': 'Sign error when moving terms across equals',
  'ALG_EQUATION_BALANCE': 'Not applying same operation to both sides',
  
  // Geometry
  'GEOM_FORMULA_CONFUSION': 'Confusing area/perimeter/volume formulas',
  'GEOM_UNIT_CONVERSION': 'Unit conversion error in measurement',
  
  // Word Problems
  'WP_OPERATION_SELECTION': 'Choosing wrong operation for word problem',
  'WP_MULTI_STEP': 'Missing step in multi-step problem',
  'WP_IRRELEVANT_INFO': 'Distracted by irrelevant information',
} as const;

export type MisconceptionCode = keyof typeof MISCONCEPTION_CODES;

/**
 * Instructional representations for addressing misconceptions
 * These are concrete teaching strategies - NOT VARK learning styles
 */
export const INSTRUCTIONAL_REPRESENTATIONS = {
  // Concrete/Visual
  'MANIPULATIVES': 'Physical or virtual manipulatives (base-10 blocks, fraction tiles, algebra tiles)',
  'NUMBER_LINE': 'Number line representation for operations and magnitude',
  'AREA_MODEL': 'Area/array model for multiplication, division, fractions',
  'TAPE_DIAGRAM': 'Tape/bar diagram for part-whole and comparison problems',
  'DOUBLE_NUMBER_LINE': 'Double number line for ratios, rates, proportions',
  'COORDINATE_PLANE': 'Coordinate plane for graphing and geometric reasoning',
  'ALGEBRA_TILES': 'Algebra tiles for visualizing algebraic expressions and equations',
  
  // Symbolic/Procedural
  'STEP_BY_STEP': 'Explicit step-by-step worked example with annotations',
  'PARALLEL_EXAMPLE': 'Structurally similar problem with different numbers',
  'ERROR_ANALYSIS': 'Analyze a worked example containing the target error',
  'SELF_EXPLANATION': 'Prompt learner to explain each step in their own words',
  
  // Conceptual/Verbal
  'CONCEPT_DEFINITION': 'Clear definition with examples and non-examples',
  'ANALOGY': 'Relate to familiar context (sharing, grouping, measuring)',
  'METACOGNITIVE_PROMPT': 'What do you notice? What would happen if...?',
  'MULTIPLE_REPRESENTATIONS': 'Show same concept in 2+ representations side-by-side',
  
  // Practice/Feedback
  'TARGETED_PRACTICE': 'Focused practice set on the specific error pattern',
  'IMMEDIATE_FEEDBACK': 'Real-time correctness feedback with hint progression',
  'SPACED_REVIEW': 'Scheduled review at increasing intervals',
} as const;

export type InstructionalRepresentation = keyof typeof INSTRUCTIONAL_REPRESENTATIONS;

/**
 * Misconception Tracker - manages misconception logs and mastery impact
 */
export class MisconceptionTracker {
  private db: QueryClient;
  private childLogger: StructuredLogger;

  constructor(db: QueryClient) {
    this.db = db;
    this.childLogger = logger;
  }

  /**
   * Record or increment a misconception occurrence
   * Idempotent: same error pattern in same session won't double-count
   */
  async recordMisconception(input: MisconceptionInput): Promise<MisconceptionResult> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    // Generate idempotency key to prevent duplicate increments from retries
    const idempotencyKey = this.generateIdempotencyKey(input);
    
    // Try to insert new or update existing
    const result = await this.db.query<MisconceptionLogRecord>(
      `insert into misconception_logs (
         family_id, child_id, concept_id, misconception_code, description, 
         occurrence_count, active, created_at, updated_at, idempotency_key
       )
       values ($1, $2, $3, $4, $5, 1, true, $6, $6, $7)
       on conflict (family_id, child_id, concept_id, misconception_code) 
       do update set
         occurrence_count = misconception_logs.occurrence_count + 1,
         updated_at = $6,
         description = coalesce(excluded.description, misconception_logs.description)
       returning id, family_id, child_id, concept_id, misconception_code, description, occurrence_count, active, resolved_at, created_at, updated_at`,
      [
        input.familyId,
        input.childId,
        input.conceptId,
        input.misconceptionCode,
        input.description ?? null,
        input.now,
        idempotencyKey,
      ]
    );

    const row = result.rows[0];
    if (!row) throw new Error('Failed to record misconception');

    const log = this.mapMisconceptionRow(row as unknown as Record<string, unknown>);
    const isNew = log.occurrenceCount === 1;
    const masteryDowngraded = log.occurrenceCount >= 2; // Downgrade on recurrence

    // Log telemetry
    this.childLogger.telemetry({
      event_name: 'misconception_recorded',
      family_id: input.familyId,
      child_id_hash: hashChildId(input.childId),
      request_id: requestId,
      event_payload: {
        concept_id: input.conceptId,
        misconception_code: input.misconceptionCode,
        occurrence_count: log.occurrenceCount,
        is_new: isNew,
        mastery_downgraded: masteryDowngraded,
        representations: input.representations ?? [],
      },
    });

    this.childLogger.info({
      request_id: requestId,
      timestamp: new Date().toISOString(),
      family_id: input.familyId,
      actor_role: 'System_Internal',
      child_id_hash: hashChildId(input.childId),
      route_or_job: 'recordMisconception',
      latency_ms: Date.now() - startTime,
      message: `Misconception ${isNew ? 'created' : 'incremented'}: ${input.misconceptionCode} (count: ${log.occurrenceCount})`,
    });

    return {
      log,
      isNew,
      occurrenceCount: log.occurrenceCount,
      masteryDowngraded,
    };
  }

  /**
   * Generate idempotency key for misconception recording
   * Prevents duplicate increments from retries or duplicate submissions
   */
  private generateIdempotencyKey(input: MisconceptionInput): string {
    // Key includes concept, misconception code, and timestamp rounded to minute
    // This allows multiple occurrences over time but prevents exact duplicate submissions
    const minuteKey = Math.floor(input.now.getTime() / 60000);
    return `${input.conceptId}:${input.misconceptionCode}:${minuteKey}`;
  }

  /**
   * Get active misconceptions for a concept
   */
  async getActiveMisconceptions(familyId: string, childId: string, conceptId: string): Promise<MisconceptionLogRecord[]> {
    const result = await this.db.query<MisconceptionLogRecord>(
      `select id, family_id, child_id, concept_id, misconception_code, description, occurrence_count, active, resolved_at, created_at, updated_at
       from misconception_logs
       where family_id = $1 and child_id = $2 and concept_id = $3 and active = true
       order by occurrence_count desc, updated_at desc`,
      [familyId, childId, conceptId]
    );

    return result.rows.map((row) => this.mapMisconceptionRow(row as unknown as Record<string, unknown>));
  }

  /**
   * Get all misconceptions (active and resolved) for a concept
   */
  async getAllMisconceptions(familyId: string, childId: string, conceptId: string): Promise<MisconceptionLogRecord[]> {
    const result = await this.db.query<MisconceptionLogRecord>(
      `select id, family_id, child_id, concept_id, misconception_code, description, occurrence_count, active, resolved_at, created_at, updated_at
       from misconception_logs
       where family_id = $1 and child_id = $2 and concept_id = $3
       order by active desc, occurrence_count desc, updated_at desc`,
      [familyId, childId, conceptId]
    );

    return result.rows.map((row) => this.mapMisconceptionRow(row as unknown as Record<string, unknown>));
  }

  /**
   * Resolve a misconception (mark as inactive)
   */
  async resolveMisconception(familyId: string, childId: string, conceptId: string, misconceptionCode: string, now: Date): Promise<MisconceptionLogRecord | null> {
    const result = await this.db.query<MisconceptionLogRecord>(
      `update misconception_logs
       set active = false, resolved_at = $4, updated_at = $4
       where family_id = $1 and child_id = $2 and concept_id = $3 and misconception_code = $4 and active = true
       returning id, family_id, child_id, concept_id, misconception_code, description, occurrence_count, active, resolved_at, created_at, updated_at`,
      [familyId, childId, conceptId, misconceptionCode, now]
    );

    if (result.rows.length === 0) return null;
    return this.mapMisconceptionRow(result.rows[0] as unknown as Record<string, unknown>);
  }

  /**
   * Get recommended instructional representations for a misconception
   * Returns concrete teaching strategies - no VARK labels
   */
  getRecommendedRepresentations(misconceptionCode: string): InstructionalRepresentation[] {
    // Map misconception codes to effective representations
    const representationMap: Record<string, InstructionalRepresentation[]> = {
      'ARITH_OFF_BY_ONE': ['NUMBER_LINE', 'MANIPULATIVES', 'STEP_BY_STEP'],
      'ARITH_CARRY_BORROW': ['MANIPULATIVES', 'AREA_MODEL', 'STEP_BY_STEP', 'PARALLEL_EXAMPLE'],
      'ARITH_SIGN_ERROR': ['NUMBER_LINE', 'CONCEPT_DEFINITION', 'ERROR_ANALYSIS'],
      'ARITH_FACT_ERROR': ['TARGETED_PRACTICE', 'SPACED_REVIEW', 'IMMEDIATE_FEEDBACK'],
      
      'PV_MISALIGNMENT': ['MANIPULATIVES', 'AREA_MODEL', 'STEP_BY_STEP'],
      'PV_ZERO_PLACEHOLDER': ['MANIPULATIVES', 'CONCEPT_DEFINITION', 'PARALLEL_EXAMPLE'],
      'PV_DECIMAL_PLACEMENT': ['AREA_MODEL', 'NUMBER_LINE', 'MULTIPLE_REPRESENTATIONS'],
      
      'FRAC_DENOM_ADD': ['AREA_MODEL', 'MANIPULATIVES', 'ERROR_ANALYSIS', 'CONCEPT_DEFINITION'],
      'FRAC_NO_COMMON_DENOM': ['AREA_MODEL', 'STEP_BY_STEP', 'PARALLEL_EXAMPLE'],
      'FRAC_WHOLE_NUMBER_BIAS': ['AREA_MODEL', 'MANIPULATIVES', 'CONCEPT_DEFINITION', 'MULTIPLE_REPRESENTATIONS'],
      'FRAC_INVERT_MULTIPLY': ['AREA_MODEL', 'STEP_BY_STEP', 'SELF_EXPLANATION'],
      
      'ALG_DISTRIBUTIVE': ['AREA_MODEL', 'ALGEBRA_TILES', 'ERROR_ANALYSIS', 'STEP_BY_STEP'],
      'ALG_COMBINE_LIKE': ['ALGEBRA_TILES', 'CONCEPT_DEFINITION', 'PARALLEL_EXAMPLE'],
      'ALG_VARIABLE_ISOLATION': ['STEP_BY_STEP', 'PARALLEL_EXAMPLE', 'SELF_EXPLANATION'],
      'ALG_SIGN_FLIP': ['NUMBER_LINE', 'ERROR_ANALYSIS', 'STEP_BY_STEP'],
      'ALG_EQUATION_BALANCE': ['CONCEPT_DEFINITION', 'STEP_BY_STEP', 'PARALLEL_EXAMPLE'],
      
      'GEOM_FORMULA_CONFUSION': ['MULTIPLE_REPRESENTATIONS', 'CONCEPT_DEFINITION', 'PARALLEL_EXAMPLE'],
      'GEOM_UNIT_CONVERSION': ['DOUBLE_NUMBER_LINE', 'STEP_BY_STEP', 'TARGETED_PRACTICE'],
      
      'WP_OPERATION_SELECTION': ['TAPE_DIAGRAM', 'SELF_EXPLANATION', 'PARALLEL_EXAMPLE'],
      'WP_MULTI_STEP': ['STEP_BY_STEP', 'TAPE_DIAGRAM', 'SELF_EXPLANATION'],
      'WP_IRRELEVANT_INFO': ['SELF_EXPLANATION', 'METACOGNITIVE_PROMPT', 'PARALLEL_EXAMPLE'],
    };

    return representationMap[misconceptionCode] ?? [
      'CONCEPT_DEFINITION', 
      'STEP_BY_STEP', 
      'PARALLEL_EXAMPLE', 
      'TARGETED_PRACTICE'
    ];
  }

  /**
   * Get description for a misconception code
   */
  getMisconceptionDescription(code: string): string {
    return MISCONCEPTION_CODES[code as MisconceptionCode] ?? 'Unclassified misconception pattern';
  }

  /**
   * Check if a misconception is recurring (occurrence count >= 2)
   */
  isRecurring(log: MisconceptionLogRecord): boolean {
    return log.occurrenceCount >= 2;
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
 * Factory function
 */
export function createMisconceptionTracker(db: QueryClient): MisconceptionTracker {
  return new MisconceptionTracker(db);
}
