import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createMasteryEngine } from '../engine';
import type { MasteryEngine, MasteryUpdateInput, MasteryStatus, MasteryRecord } from '../engine';
import type { QueryClient } from '../../db/query-client';
import type { TransferCheckValidator } from '../../tutor/state-machine';

// Mock database client
type MockDb = QueryClient & { _mockQuery: ReturnType<typeof vi.fn> };

const createMockDb = () => {
  const mockQuery = vi.fn();
  return {
    query: mockQuery,
    _mockQuery: mockQuery,
  } as unknown as MockDb;
};

// Mock transfer validator
const createMockTransferValidator = (): TransferCheckValidator => ({
  generateTransferProblem: vi.fn(),
  verifyTransferAnswer: vi.fn(),
  areProblemsDistinct: vi.fn().mockReturnValue(true),
});

// Helper to create a base mastery record (camelCase as returned by mapMasteryRow)
const createMockMastery = (overrides: Partial<MasteryRecord> = {}): MasteryRecord => ({
  id: 'mastery-1',
  familyId: 'fam-1',
  childId: 'child-1',
  conceptId: 'concept-1',
  status: 'unseen',
  independentAccuracy: null,
  hintReliance: null,
  confidence: null,
  nextReviewAt: null,
  lastEvidenceAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

// Helper to create updated mastery after update
const createUpdatedMastery = (base: MasteryRecord, updates: Partial<{
  status: MasteryStatus;
  independentAccuracy: number | null;
  hintReliance: number | null;
  confidence: number | null;
}>): MasteryRecord => ({
  ...base,
  status: updates.status ?? base.status,
  independentAccuracy: updates.independentAccuracy ?? base.independentAccuracy,
  hintReliance: updates.hintReliance ?? base.hintReliance,
  confidence: updates.confidence ?? base.confidence,
  updatedAt: new Date(),
});

// Convert to DB row format (snake_case) for mock query returns
const toDbRow = (mastery: MasteryRecord) => ({
  id: mastery.id,
  family_id: mastery.familyId,
  child_id: mastery.childId,
  concept_id: mastery.conceptId,
  status: mastery.status,
  independent_accuracy: mastery.independentAccuracy,
  hint_reliance: mastery.hintReliance,
  confidence: mastery.confidence,
  next_review_at: mastery.nextReviewAt,
  last_evidence_at: mastery.lastEvidenceAt,
  created_at: mastery.createdAt,
  updated_at: mastery.updatedAt,
});

describe('S-1.5 Mastery Engine', () => {
  let db: MockDb;
  let transferValidator: TransferCheckValidator;
  let engine: MasteryEngine;

  beforeEach(() => {
    db = createMockDb();
    transferValidator = createMockTransferValidator();
    engine = createMasteryEngine(db, transferValidator);
    vi.clearAllMocks();
  });

  const baseInput: MasteryUpdateInput = {
    familyId: 'fam-1',
    childId: 'child-1',
    conceptId: 'concept-1',
    evidenceType: 'activity_performance',
    isCorrect: true,
    hintsUsed: 0,
    now: new Date('2026-01-15T10:00:00Z'),
  };

  const setupNewMasteryFlow = (initialStatus: MasteryStatus = 'unseen', finalUpdates: Partial<{
    status: MasteryStatus;
    confidence: number;
    independentAccuracy: number | null;
    hintReliance: number | null;
  }> = {}) => {
    const initialMastery = createMockMastery({ status: initialStatus });
    const finalMastery = createUpdatedMastery(initialMastery, finalUpdates);
    const evidenceId = 'evidence-1';

    db._mockQuery
      .mockResolvedValueOnce({ rows: [] }) // getMastery - not found
      .mockResolvedValueOnce({ rows: [toDbRow(initialMastery)] }) // create mastery
      .mockResolvedValueOnce({ rows: [{ id: evidenceId }] }) // insert evidence
      .mockResolvedValueOnce({ rows: [] }); // getActiveMisconceptions

    if (finalUpdates.status !== initialStatus || 
        finalUpdates.confidence !== undefined ||
        finalUpdates.independentAccuracy !== undefined ||
        finalUpdates.hintReliance !== undefined) {
      db._mockQuery.mockResolvedValueOnce({ rows: [toDbRow(finalMastery)] });
    }

    return { initialMastery, finalMastery, evidenceId };
  };

  const setupExistingMasteryFlow = (initialMastery: MasteryRecord, finalUpdates: Partial<{
    status: MasteryStatus;
    confidence: number;
    independentAccuracy: number | null;
    hintReliance: number | null;
  }> = {}, misconceptions: any[] = []) => {
    const finalMastery = createUpdatedMastery(initialMastery, finalUpdates);
    const evidenceId = 'evidence-1';

    db._mockQuery
      .mockResolvedValueOnce({ rows: [toDbRow(initialMastery)] }) // getMastery - found
      .mockResolvedValueOnce({ rows: [{ id: evidenceId }] }) // insert evidence
      .mockResolvedValueOnce({ rows: misconceptions }); // getActiveMisconceptions

    if (finalUpdates.status !== initialMastery.status || 
        finalUpdates.confidence !== undefined ||
        finalUpdates.independentAccuracy !== undefined ||
        finalUpdates.hintReliance !== undefined) {
      db._mockQuery.mockResolvedValueOnce({ rows: [toDbRow(finalMastery)] });
    }

    return { initialMastery, finalMastery, evidenceId };
  };

  const setupIdempotentFlow = (mastery: MasteryRecord) => {
    const evidenceId = 'evidence-1';
    
    db._mockQuery
      .mockResolvedValueOnce({ rows: [toDbRow(mastery)] }) // getMastery
      .mockResolvedValueOnce({ rows: [] }) // insert evidence - conflict
      .mockResolvedValueOnce({ rows: [{ id: evidenceId }] }) // select existing evidence
      .mockResolvedValueOnce({ rows: [] }); // getActiveMisconceptions
  };

  describe('AC-1.5.1: Independent state updates', () => {
    it('creates new mastery record for unseen concept', async () => {
      setupNewMasteryFlow('unseen', { status: 'developing', confidence: 70 });

      const result = await engine.processEvidence(baseInput);

      expect(result.previousStatus).toBe('unseen');
      expect(result.newStatus).toBe('developing');
      expect(result.reasons).toContain('First independent success - developing');
    });

    it('worksheet completion with hints -> developing (never mastered)', async () => {
      setupNewMasteryFlow('unseen', { status: 'developing', confidence: 50 });

      const worksheetInput = {
        ...baseInput,
        evidenceType: 'worksheet_completion' as const,
        hintsUsed: 2,
        isCorrect: true,
      };

      const result = await engine.processEvidence(worksheetInput);

      expect(result.newStatus).toBe('developing');
      expect(result.reasons).toContain('Worksheet completed with hints - developing');
      expect(result.newStatus).not.toBe('mastered');
    });

    it('assignment completion updates independently', async () => {
      setupNewMasteryFlow('unseen', { status: 'developing', confidence: 40 });

      const assignmentInput = {
        ...baseInput,
        evidenceType: 'assignment_completion' as const,
        isCorrect: null,
      };

      const result = await engine.processEvidence(assignmentInput);

      expect(result.newStatus).toBe('developing');
      expect(result.reasons).toContain('Assignment completed - evidence recorded');
    });

    it('idempotent evidence prevents duplicate increments', async () => {
      const mastery = createMockMastery({ status: 'developing', confidence: 75, independentAccuracy: 0.8, hintReliance: 0.1 });
      setupIdempotentFlow(mastery);

      const result = await engine.processEvidence(baseInput);

      expect(result.reasons).toContain('Idempotent evidence - no state change');
      expect(result.newStatus).toBe('developing');
    });
  });

  describe('AC-1.5.2: Mastered requires independent accuracy + zero misconceptions + transfer check', () => {
    it('transfer check passed advances developing -> needs_review', async () => {
      setupExistingMasteryFlow(
        createMockMastery({ status: 'developing', independentAccuracy: 0.75, hintReliance: 0.15, confidence: 70 }),
        { status: 'needs_review', confidence: 80 }
      );

      const transferInput = {
        ...baseInput,
        evidenceType: 'transfer_check' as const,
        transferCheckPassed: true,
      };

      const result = await engine.processEvidence(transferInput);

      expect(result.previousStatus).toBe('developing');
      expect(result.newStatus).toBe('needs_review');
      expect(result.reasons).toContain('Transfer check passed');
      expect(result.reasons).toContain('Advanced to needs_review after transfer check');
    });

    it('mastered requires all conditions: accuracy >= 80%, hints <= 20%, no misconceptions, confidence >= 80%', async () => {
      setupExistingMasteryFlow(
        createMockMastery({ status: 'needs_review', independentAccuracy: 0.85, hintReliance: 0.1, confidence: 85 }),
        { status: 'mastered', confidence: 90 }
      );

      const transferInput = {
        ...baseInput,
        evidenceType: 'transfer_check' as const,
        transferCheckPassed: true,
      };

      const result = await engine.processEvidence(transferInput);

      expect(result.newStatus).toBe('mastered');
      expect(result.reasons).toContain('Achieved mastered: independent accuracy + no misconceptions + transfer check');
    });

    it('does NOT achieve mastered if independent accuracy < 80%', async () => {
      // Use 0.70 so weighted update (0.70*0.7 + 1.0*0.3 = 0.79) stays below 0.80
      setupExistingMasteryFlow(
        createMockMastery({ status: 'needs_review', independentAccuracy: 0.70, hintReliance: 0.1, confidence: 85 }),
        {} // No change
      );

      const transferInput = {
        ...baseInput,
        evidenceType: 'transfer_check' as const,
        transferCheckPassed: true,
      };

      const result = await engine.processEvidence(transferInput);

      expect(result.newStatus).toBe('needs_review');
      expect(result.reasons).toContain('Transfer check passed but not yet ready for mastered');
    });

    it('does NOT achieve mastered if hint reliance > 20%', async () => {
      setupExistingMasteryFlow(
        createMockMastery({ status: 'needs_review', independentAccuracy: 0.85, hintReliance: 0.3, confidence: 85 }),
        {} // No change
      );

      const transferInput = {
        ...baseInput,
        evidenceType: 'transfer_check' as const,
        transferCheckPassed: true,
      };

      const result = await engine.processEvidence(transferInput);

      expect(result.newStatus).toBe('needs_review');
    });

    it('does NOT achieve mastered if active misconceptions exist', async () => {
      const mockMisconception = {
        id: 'mis-1',
        family_id: 'fam-1',
        child_id: 'child-1',
        concept_id: 'concept-1',
        misconception_code: 'ARITH_FACT_ERROR',
        description: 'Basic fact retrieval error',
        occurrence_count: 2,
        active: true,
        resolved_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      setupExistingMasteryFlow(
        createMockMastery({ status: 'needs_review', independentAccuracy: 0.85, hintReliance: 0.1, confidence: 85 }),
        {}, // No change
        [mockMisconception]
      );

      const transferInput = {
        ...baseInput,
        evidenceType: 'transfer_check' as const,
        transferCheckPassed: true,
      };

      const result = await engine.processEvidence(transferInput);

      expect(result.newStatus).toBe('needs_review');
    });
  });

  describe('AC-1.5.3: Misconceptions downgrade mastery', () => {
    it('active misconceptions downgrade mastered -> needs_review', async () => {
      const mockMisconception = {
        id: 'mis-1',
        family_id: 'fam-1',
        child_id: 'child-1',
        concept_id: 'concept-1',
        misconception_code: 'ALG_DISTRIBUTIVE',
        description: 'Distributive property error',
        occurrence_count: 3,
        active: true,
        resolved_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      setupExistingMasteryFlow(
        createMockMastery({ status: 'mastered', independentAccuracy: 0.9, hintReliance: 0.05, confidence: 95 }),
        { status: 'needs_review', confidence: 70 },
        [mockMisconception]
      );

      const activityInput = {
        ...baseInput,
        evidenceType: 'activity_performance' as const,
        isCorrect: false,
        hintsUsed: 0,
      };

      const result = await engine.processEvidence(activityInput);

      expect(result.previousStatus).toBe('mastered');
      expect(result.newStatus).toBe('needs_review');
      expect(result.reasons).toContain('Active misconceptions detected - downgraded to needs_review');
    });

    it('active misconceptions downgrade needs_review -> developing', async () => {
      const mockMisconception = {
        id: 'mis-1',
        family_id: 'fam-1',
        child_id: 'child-1',
        concept_id: 'concept-1',
        misconception_code: 'FRAC_DENOM_ADD',
        description: 'Adding denominators',
        occurrence_count: 1,
        active: true,
        resolved_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      setupExistingMasteryFlow(
        createMockMastery({ status: 'needs_review', independentAccuracy: 0.82, hintReliance: 0.15, confidence: 82 }),
        { status: 'developing', confidence: 60 },
        [mockMisconception]
      );

      const activityInput = {
        ...baseInput,
        evidenceType: 'activity_performance' as const,
        isCorrect: false,
        hintsUsed: 0,
      };

      const result = await engine.processEvidence(activityInput);

      expect(result.newStatus).toBe('developing');
      expect(result.reasons).toContain('Active misconceptions - downgraded to developing');
    });
  });
});
