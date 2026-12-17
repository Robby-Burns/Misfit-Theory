import { describe, expect, it, vi } from 'vitest';
import {
  validateGameRound,
  validateZodSchema,
  validateCurriculum,
  verifyAnswers,
  checkTransferDistinctness,
  CONCEPT_ALIASES,
} from '../validator';
import { stepBuilderRoundSchema, spotTheBugRoundSchema, conceptMatcherRoundSchema } from '../schemas';

// Mock the verification client
vi.mock('@/lib/verification/client', () => ({
  verify: vi.fn().mockResolvedValue({
    problem_id: 'test',
    verification_type: 'numeric_equality',
    status: 'verified_correct',
    is_correct: true,
    canonical_form: '42',
    expected_canonical: '42',
    feedback: 'Correct!',
    error_details: null,
    latency_ms: 10,
  }),
}));

describe('Content Validation Pipeline (S-2.2)', () => {
  describe('Stage 1: Zod Schema Validation', () => {
    it('validates valid StepBuilder round', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('step_builder');
    });
    
    it('validates valid SpotTheBug round', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'spot_the_bug' as const,
        payload: {
          problem: 'Add 5 + 3',
          correctSteps: ['5 + 3 = 8', 'Answer: 8'],
          buggyStepIndex: 0,
          buggyStep: '5 + 3 = 7',
          bugType: 'arithmetic' as const,
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('spot_the_bug');
    });
    
    it('validates valid ConceptMatcher round', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'concept_matcher' as const,
        payload: {
          concept: 'addition',
          pairs: [
            { left: '5 + 3', right: '8' },
            { left: '2 + 4', right: '6' },
            { left: '7 + 1', right: '8' },
          ],
          verificationType: 'multiple_choice' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('concept_matcher');
    });
    
    it('rejects invalid round (missing required fields)', () => {
      const round = {
        conceptId: 'addition-within-20',
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].stage).toBe('zod');
    });
    
    it('rejects invalid grade level', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '13',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(false);
    });
    
    it('rejects StepBuilder with too few steps', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['only one step'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(false);
    });
    
    it('rejects ConceptMatcher with too few pairs', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'concept_matcher' as const,
        payload: {
          concept: 'addition',
          pairs: [
            { left: '5 + 3', right: '8' },
            { left: '2 + 4', right: '6' },
          ],
          verificationType: 'multiple_choice' as const,
        },
      };
      
      const result = validateZodSchema(round);
      expect(result.success).toBe(false);
    });
  });
  
  describe('Stage 2: Curriculum/Grade Check', () => {
    it('passes for valid concept and matching grade', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateCurriculum(round);
      expect(result.valid).toBe(true);
      expect(result.gradeMatch).toBe(true);
      expect(result.conceptKey).toBe('addition-within-20');
    });
    
    it('passes for alias match', () => {
      const round = {
        conceptId: 'addition',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateCurriculum(round);
      expect(result.valid).toBe(true);
      expect(result.conceptKey).toBe('addition-within-20');
    });
    
    it('fails for unknown concept', () => {
      const round = {
        conceptId: 'unknown-concept',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateCurriculum(round);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
    
    it('fails for grade level mismatch', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '3',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = validateCurriculum(round);
      expect(result.valid).toBe(false);
      expect(result.gradeMatch).toBe(false);
      expect(result.errors[0]).toContain('Grade level mismatch');
    });
  });
  
  describe('Stage 3: Deterministic Answer Verification', () => {
    it('verifies StepBuilder round', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await verifyAnswers(round);
      expect(result.success).toBe(true);
    });
    
    it('verifies SpotTheBug round', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'spot_the_bug' as const,
        payload: {
          problem: 'Add 5 + 3',
          correctSteps: ['5 + 3 = 8', 'Answer: 8'],
          buggyStepIndex: 0,
          buggyStep: '5 + 3 = 7',
          bugType: 'arithmetic' as const,
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await verifyAnswers(round);
      expect(result.success).toBe(true);
    });
    
    it('verifies ConceptMatcher round', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'concept_matcher' as const,
        payload: {
          concept: 'addition',
          pairs: [
            { left: '5 + 3', right: '8' },
            { left: '2 + 4', right: '6' },
            { left: '7 + 1', right: '8' },
          ],
          verificationType: 'multiple_choice' as const,
        },
      };
      
      const result = await verifyAnswers(round);
      expect(result.success).toBe(true);
    });
  });
  
  describe('Stage 4: Transfer Problem Structural Distinctness', () => {
    it('passes for structurally distinct buggy step', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'spot_the_bug' as const,
        payload: {
          problem: 'Add 5 + 3',
          correctSteps: ['5 + 3 = 8', 'Answer: 8'],
          buggyStepIndex: 0,
          buggyStep: '5 - 3 = 2',
          bugType: 'operation' as const,
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = checkTransferDistinctness(round);
      expect(result.distinct).toBe(true);
    });
    
    it('fails for digit-swap-only buggy step', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'spot_the_bug' as const,
        payload: {
          problem: 'Add 5 + 3',
          correctSteps: ['5 + 3 = 8', 'Answer: 8'],
          buggyStepIndex: 0,
          buggyStep: '3 + 5 = 8',
          bugType: 'arithmetic' as const,
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = checkTransferDistinctness(round);
      expect(result.distinct).toBe(false);
      expect(result.reason).toContain('digit swap');
    });
    
    it('passes for non-spot-the-bug rounds', () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = checkTransferDistinctness(round);
      expect(result.distinct).toBe(true);
    });
  });
  
  describe('Full Pipeline Integration', () => {
    it('passes valid StepBuilder round through all stages', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await validateGameRound(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('step_builder');
      expect(result.retryCount).toBe(0);
      expect(result.fallbackUsed).toBe(false);
    });
    
    it('passes valid SpotTheBug round through all stages', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'spot_the_bug' as const,
        payload: {
          problem: 'Add 5 + 3',
          correctSteps: ['5 + 3 = 8', 'Answer: 8'],
          buggyStepIndex: 0,
          buggyStep: '5 - 3 = 2',
          bugType: 'operation' as const,
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await validateGameRound(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('spot_the_bug');
    });
    
    it('passes valid ConceptMatcher round through all stages', async () => {
      const round = {
        conceptId: 'addition-within-20',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'concept_matcher' as const,
        payload: {
          concept: 'addition',
          pairs: [
            { left: '5 + 3', right: '8' },
            { left: '2 + 4', right: '6' },
            { left: '7 + 1', right: '8' },
          ],
          verificationType: 'multiple_choice' as const,
        },
      };
      
      const result = await validateGameRound(round);
      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('concept_matcher');
    });
    
    it('retries on validation failure up to maxRetries', async () => {
      const round = {
        conceptId: 'unknown-concept',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await validateGameRound(round, { maxRetries: 2, fallbackToProblemBank: false });
      expect(result.success).toBe(false);
      expect(result.retryCount).toBe(3);
    });
    
    it('uses fallback when max retries exceeded and fallback enabled', async () => {
      const round = {
        conceptId: 'unknown-concept',
        gradeLevel: '1',
        difficulty: 'Explorer' as const,
        type: 'step_builder' as const,
        payload: {
          problem: 'Add 5 + 3',
          expectedSteps: ['5 + 3 = 8', 'Answer: 8'],
          verificationType: 'ordered_steps' as const,
        },
      };
      
      const result = await validateGameRound(round, { maxRetries: 1, fallbackToProblemBank: true });
      expect(result.success).toBe(true);
      expect(result.fallbackUsed).toBe(true);
      expect(result.data?.metadata?.fallbackUsed).toBe(true);
    });
  });
});

describe('Concept Aliases', () => {
  it('covers all required grade levels K-12', () => {
    const gradeLevels = new Set(CONCEPT_ALIASES.map(a => a.gradeLevel));
    const required = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
    
    required.forEach(grade => {
      expect(gradeLevels.has(grade)).toBe(true);
    });
  });
  
  it('has unique aliases (case-insensitive)', () => {
    const aliases = CONCEPT_ALIASES.map(a => a.alias.toLowerCase());
    const uniqueAliases = new Set(aliases);
    expect(uniqueAliases.size).toBe(aliases.length);
  });
});
