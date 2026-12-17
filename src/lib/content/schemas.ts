/**
 * Zod schemas for all game round types (S-2.2)
 * Used by content validation pipeline to ensure AI-generated rounds are valid
 */

import { z } from 'zod';

// Base schema shared by all game rounds
export const baseGameRoundSchema = z.object({
  conceptId: z.string().min(1),
  gradeLevel: z.string().regex(/^(K|[1-9]|1[0-2])$/),
  difficulty: z.enum(['Explorer', 'Adventurer', 'Challenger', 'Studio']),
  metadata: z.object({
    generatedAt: z.string().datetime(),
    generatorVersion: z.string(),
    validationPassed: z.boolean(),
    retryCount: z.number().int().min(0).max(2),
    fallbackUsed: z.boolean().default(false),
  }).optional(),
});

// StepBuilder: Ordered step construction
export const stepBuilderRoundSchema = baseGameRoundSchema.extend({
  type: z.literal('step_builder'),
  payload: z.object({
    problem: z.string().min(1),
    expectedSteps: z.array(z.string().min(1)).min(2).max(10),
    stepHints: z.array(z.string()).optional(),
    verificationType: z.enum(['ordered_steps']).default('ordered_steps'),
  }),
});

// SpotTheBug: Valid step sequence with single injected error
export const spotTheBugRoundSchema = baseGameRoundSchema.extend({
  type: z.literal('spot_the_bug'),
  payload: z.object({
    problem: z.string().min(1),
    correctSteps: z.array(z.string().min(1)).min(2).max(10),
    buggyStepIndex: z.number().int().min(0),
    buggyStep: z.string().min(1),
    bugType: z.enum(['arithmetic', 'sign', 'operation', 'logic', 'unit']),
    verificationType: z.enum(['ordered_steps']).default('ordered_steps'),
  }),
});

// ConceptMatcher: Two-column match pairs
export const conceptMatcherRoundSchema = baseGameRoundSchema.extend({
  type: z.literal('concept_matcher'),
  payload: z.object({
    concept: z.string().min(1),
    pairs: z.array(z.object({
      left: z.string().min(1),
      right: z.string().min(1),
    })).min(3).max(8),
    distractors: z.array(z.string()).min(0).max(4).optional(),
    verificationType: z.enum(['multiple_choice']).default('multiple_choice'),
  }),
});

// Union of all game round types
export const gameRoundSchema = z.discriminatedUnion('type', [
  stepBuilderRoundSchema,
  spotTheBugRoundSchema,
  conceptMatcherRoundSchema,
]);

// Inferred types
export type BaseGameRound = z.infer<typeof baseGameRoundSchema>;
export type StepBuilderRound = z.infer<typeof stepBuilderRoundSchema>;
export type SpotTheBugRound = z.infer<typeof spotTheBugRoundSchema>;
export type ConceptMatcherRound = z.infer<typeof conceptMatcherRoundSchema>;
export type GameRound = z.infer<typeof gameRoundSchema>;

// Curriculum/Grade check - concept aliases from seeded DB
export const conceptAliasSchema = z.object({
  alias: z.string(),
  conceptKey: z.string(),
  gradeLevel: z.string(),
  subject: z.string(),
});

export type ConceptAlias = z.infer<typeof conceptAliasSchema>;

// Validation result types
export interface ValidationResult<T = GameRound> {
  success: boolean;
  data?: T;
  errors: ValidationError[];
  retryCount: number;
  fallbackUsed: boolean;
}

export interface ValidationError {
  stage: 'zod' | 'curriculum' | 'verification' | 'transfer_distinctness';
  message: string;
  path?: string[];
}

export interface CurriculumCheckResult {
  valid: boolean;
  conceptKey?: string;
  gradeMatch: boolean;
  errors: string[];
}

export interface TransferDistinctnessResult {
  distinct: boolean;
  reason?: string;
}

// Pipeline configuration
export interface ValidationPipelineConfig {
  maxRetries: number;
  enableCurriculumCheck: boolean;
  enableVerification: boolean;
  enableTransferDistinctness: boolean;
  fallbackToProblemBank: boolean;
}

export const DEFAULT_VALIDATION_CONFIG: ValidationPipelineConfig = {
  maxRetries: 2,
  enableCurriculumCheck: true,
  enableVerification: true,
  enableTransferDistinctness: true,
  fallbackToProblemBank: true,
};
