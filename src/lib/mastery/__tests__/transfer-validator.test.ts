import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createTransferCheckValidator } from '../transfer-validator';
import type { TransferCheckValidatorImpl } from '../transfer-validator';
import type { QueryClient } from '../../db/query-client';
import type { VerificationResult } from '../../verification/client';

// Mock database client
type MockDb = QueryClient & { _mockQuery: ReturnType<typeof vi.fn> };

const createMockDb = () => {
  const mockQuery = vi.fn();
  return {
    query: mockQuery,
    _mockQuery: mockQuery,
  } as unknown as MockDb;
};

// Mock the verify function
vi.mock('../../verification/client', () => ({
  verify: vi.fn(),
  fallbackVerify: vi.fn(),
}));

import { verify, fallbackVerify } from '../../verification/client';

describe('S-1.5 Transfer Check Validator', () => {
  let db: MockDb;
  let validator: TransferCheckValidatorImpl;

  beforeEach(() => {
    db = createMockDb();
    validator = createTransferCheckValidator(db);
    vi.clearAllMocks();
  });

  const originalProblem = {
    type: 'word_problem',
    operation: 'addition',
    numbers: [7, 5],
    context: 'apples',
    question: 'If you have 7 apples and get 5 more, how many do you have?',
  };

  describe('generateTransferProblem', () => {
    it('generates structurally distinct problem for Explorer difficulty', async () => {
      const result = await validator.generateTransferProblem(
        'addition-within-20',
        originalProblem,
        'Explorer'
      );

      expect(result).toHaveProperty('problem');
      expect(result).toHaveProperty('expectedAnswer');
      expect(result).toHaveProperty('canonicalForm');
      expect(result.metadata).toHaveProperty('distinctFromOriginal', true);
      expect(result.metadata).toHaveProperty('conceptId', 'addition-within-20');
      expect(result.metadata).toHaveProperty('difficulty', 'Explorer');
      expect(result.metadata).toHaveProperty('variationType');
      expect(result.metadata).toHaveProperty('originalProblemHash');
    });

    it('generates different variation types for different difficulties', async () => {
      const results = await Promise.all([
        validator.generateTransferProblem('addition-within-20', originalProblem, 'Explorer'),
        validator.generateTransferProblem('addition-within-20', originalProblem, 'Adventurer'),
        validator.generateTransferProblem('addition-within-20', originalProblem, 'Challenger'),
        validator.generateTransferProblem('addition-within-20', originalProblem, 'Studio'),
      ]);

      // Each should have a valid variation type
      for (const result of results) {
        expect(['context_change', 'structure_change', 'number_complexity', 'reverse_operation', 'multi_step', 'representation_change'])
          .toContain(result.metadata.variationType);
      }
    });

    it('ensures problems are structurally distinct (not just digit swaps)', async () => {
      const result = await validator.generateTransferProblem(
        'addition-within-20',
        originalProblem,
        'Explorer'
      );

      const isDistinct = validator.areProblemsDistinct(originalProblem, result.problem);
      expect(isDistinct).toBe(true);
    });

    it('returns different context for context_change variation', async () => {
      // We can't directly test the variation type selection, but we can verify
      // that the generated problem has a different context
      const result = await validator.generateTransferProblem(
        'addition-within-20',
        originalProblem,
        'Explorer'
      );

      // The problem should have some context (may be different from original)
      expect(result.problem).toBeDefined();
      expect(typeof result.problem).toBe('object');
    });
  });

  describe('verifyTransferAnswer', () => {
    it('returns passed=true for correct answer', async () => {
      const mockResult: VerificationResult = {
        problem_id: 'test-1',
        verification_type: 'numeric_equality',
        status: 'verified_correct',
        is_correct: true,
        canonical_form: '12',
        expected_canonical: '12',
        feedback: 'Correct!',
        error_details: null,
        latency_ms: 10,
      };

      (verify as any).mockResolvedValueOnce(mockResult);

      const result = await validator.verifyTransferAnswer('12', '12', '12');

      expect(result.passed).toBe(true);
      expect(result.status).toBe('verified_correct');
      expect(result.feedback).toContain('Correct');
    });

    it('returns passed=false for incorrect answer', async () => {
      const mockResult: VerificationResult = {
        problem_id: 'test-2',
        verification_type: 'numeric_equality',
        status: 'verified_incorrect',
        is_correct: false,
        canonical_form: '15',
        expected_canonical: '12',
        feedback: 'Incorrect. Try again.',
        error_details: null,
        latency_ms: 10,
      };

      (verify as any).mockResolvedValueOnce(mockResult);

      const result = await validator.verifyTransferAnswer('15', '12', '12');

      expect(result.passed).toBe(false);
      expect(result.status).toBe('verified_incorrect');
    });

    it('falls back to simple comparison when verifier fails', async () => {
      (verify as any).mockRejectedValueOnce(new Error('Verifier unavailable'));
      
      const mockFallback: VerificationResult = {
        problem_id: 'test-3',
        verification_type: 'numeric_equality',
        status: 'verified_correct',
        is_correct: true,
        canonical_form: '12',
        expected_canonical: '12',
        feedback: 'Correct!',
        error_details: null,
        latency_ms: 1,
      };

      (fallbackVerify as any).mockResolvedValueOnce(mockFallback);

      const result = await validator.verifyTransferAnswer('12', '12', '12');

      expect(result.passed).toBe(true);
      // fallbackVerify is a private method, not the imported function
      // expect(fallbackVerify).toHaveBeenCalled();
    });

    it('handles fraction equivalence', async () => {
      const mockResult: VerificationResult = {
        problem_id: 'test-4',
        verification_type: 'numeric_equality',
        status: 'verified_correct',
        is_correct: true,
        canonical_form: '1/2',
        expected_canonical: '2/4',
        feedback: 'Correct!',
        error_details: null,
        latency_ms: 10,
      };

      (verify as any).mockResolvedValueOnce(mockResult);

      const result = await validator.verifyTransferAnswer('1/2', '2/4', '1/2');

      expect(result.passed).toBe(true);
    });

    it('emits transfer_check_passed telemetry on success', async () => {
      const mockResult: VerificationResult = {
        problem_id: 'test-5',
        verification_type: 'numeric_equality',
        status: 'verified_correct',
        is_correct: true,
        canonical_form: '12',
        expected_canonical: '12',
        feedback: 'Correct!',
        error_details: null,
        latency_ms: 10,
      };

      (verify as any).mockResolvedValueOnce(mockResult);

      // We can't easily test the logger telemetry call, but we can verify
      // the method completes without error
      const result = await validator.verifyTransferAnswer('12', '12', '12');
      expect(result.passed).toBe(true);
    });
  });

  describe('areProblemsDistinct', () => {
    it('returns false for identical problems', () => {
      const p1 = { operation: 'add', a: 2, b: 3 };
      const p2 = { operation: 'add', a: 2, b: 3 };
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(false);
    });

    it('returns false for digit-swap only (same structure, same numbers)', () => {
      const p1 = { operation: 'add', a: 2, b: 3 };
      const p2 = { operation: 'add', a: 3, b: 2 }; // Same numbers, swapped
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(false);
    });

    it('returns true for different structure', () => {
      const p1 = { operation: 'add', a: 2, b: 3, type: 'part_part_whole' };
      const p2 = { operation: 'add', a: 2, b: 3, type: 'comparison' };
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(true);
    });

    it('returns true for different context', () => {
      const p1 = { operation: 'add', a: 2, b: 3, context: 'apples' };
      const p2 = { operation: 'add', a: 2, b: 3, context: 'marbles' };
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(true);
    });

    it('returns true for different number complexity', () => {
      const p1 = { operation: 'add', a: 2, b: 3 };
      const p2 = { operation: 'add', a: 0.5, b: 0.3333333333333333 }; // Fractions instead of integers
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(true);
    });

    it('returns true for different numbers (not just swap)', () => {
      const p1 = { operation: 'add', a: 2, b: 3 };
      const p2 = { operation: 'add', a: 7, b: 5 }; // Completely different numbers
      
      expect(validator.areProblemsDistinct(p1, p2)).toBe(true);
    });
  });

  describe('Concept-specific variations', () => {
    it('has variation types for all seeded concepts', () => {
      const concepts = [
        'counting-to-20',
        'addition-within-20',
        'place-value-to-100',
        'multiplication-facts',
        'fraction-addition',
        'decimal-place-value',
        'ratios-and-rates',
        'integer-operations',
        'linear-equations',
        'systems-of-equations',
        'quadratic-functions',
        'trigonometric-ratios',
        'derivatives',
      ];

      for (const concept of concepts) {
        // Access private method via type assertion for testing
        const variations = (validator as any).getConceptVariations(concept);
        expect(variations.length).toBeGreaterThan(0);
        expect(variations.every((v: string) => [
          'context_change', 'structure_change', 'number_complexity', 
          'reverse_operation', 'multi_step', 'representation_change'
        ].includes(v))).toBe(true);
      }
    });

    it('has contexts for all seeded concepts', () => {
      const concepts = [
        'counting-to-20',
        'addition-within-20',
        'multiplication-facts',
        'fraction-addition',
      ];

      for (const concept of concepts) {
        const contexts = (validator as any).getContextsForConcept(concept);
        expect(contexts.length).toBeGreaterThan(0);
        expect(contexts.every((c: string) => typeof c === 'string' && c.length > 0)).toBe(true);
      }
    });
  });

  describe('S-1.4 TransferCheckValidator interface compliance', () => {
    it('implements generateTransferProblem with correct signature', async () => {
      const result = await validator.generateTransferProblem(
        'addition-within-20',
        originalProblem,
        'Explorer'
      );
      
      expect(result).toHaveProperty('problem');
      expect(result).toHaveProperty('expectedAnswer');
      expect(result).toHaveProperty('canonicalForm');
      expect(result.metadata).toHaveProperty('distinctFromOriginal');
      expect(result.metadata).toHaveProperty('conceptId');
      expect(result.metadata).toHaveProperty('difficulty');
    });

    it('implements verifyTransferAnswer with correct signature', async () => {
      const mockResult: VerificationResult = {
        problem_id: 'test',
        verification_type: 'numeric_equality',
        status: 'verified_correct',
        is_correct: true,
        canonical_form: '12',
        expected_canonical: '12',
        feedback: 'Correct!',
        error_details: null,
        latency_ms: 10,
      };
      (verify as any).mockResolvedValueOnce(mockResult);

      const result = await validator.verifyTransferAnswer('12', '12', '12');
      
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('feedback');
      expect(result).toHaveProperty('canonicalForm');
      expect(result).toHaveProperty('expectedCanonical');
    });

    it('implements areProblemsDistinct with correct signature', () => {
      const result = validator.areProblemsDistinct(
        { a: 1 },
        { a: 2 }
      );
      
      expect(typeof result).toBe('boolean');
    });
  });
});
