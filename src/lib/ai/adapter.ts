/**
 * AI Adapter Boundary (SPEC-001 §17 Portability Requirements)
 *
 * All LLM/vision calls MUST go through this adapter interface.
 * No provider SDK may be imported directly in business logic or UI components.
 * Verified by static import lint rule (AC-1.1.3).
 */

import type { z } from 'zod';

/**
 * Standardized AI provider interface.
 * Implementations are swapped via environment configuration.
 */
export interface AIProvider {
  readonly name: string;

  /**
   * Generate structured output from a prompt with schema validation.
   */
  generateStructured<T extends z.ZodTypeAny>(
    prompt: string,
    schema: T,
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<z.infer<T>>;

  /**
   * Generate text completion.
   */
  generateText(
    prompt: string,
    options?: { temperature?: number; maxTokens?: number; systemPrompt?: string }
  ): Promise<string>;

  /**
   * Vision/OCR extraction from image.
   */
  extractFromImage(
    imageBase64: string,
    prompt: string,
    options?: { detail?: 'low' | 'high' }
  ): Promise<OCRExtractionResult>;
}

/**
 * OCR extraction result with per-element confidence (SPEC-001 FR-003).
 */
export interface OCRExtractionResult {
  problems: Array<{
    problemNumber: string;
    printedEquation: string;
    handwrittenWork: string;
    criticalSymbols: Array<{ symbol: string; confidence: 'high' | 'medium' | 'low' }>;
    diagramLabels: Array<{ label: string; confidence: 'high' | 'medium' | 'low' }>;
    overallConfidence: 'high' | 'medium' | 'low';
    rawJson: Record<string, unknown>;
  }>;
  processingTimeMs: number;
}

/**
 * Tutor dialogue proposal (SPEC-001 FR-005).
 */
export interface TutorDialogueProposal {
  state:
    | 'INDEPENDENT_ATTEMPT'
    | 'HINT_1_DIRECTION'
    | 'HINT_2_NARROW'
    | 'HINT_3_TARGETED'
    | 'PARALLEL_WORKED_EXAMPLE'
    | 'RETURN_TO_ORIGINAL'
    | 'TRANSFER_CHECK';
  message: string;
  suggestedNextState?: TutorDialogueProposal['state'];
  workedExample?: {
    problem: string;
    solution: string;
    distinctFromOriginal: boolean;
  };
  transferCheckProblem?: string;
}

/**
 * Protégé mode question proposal (SPEC-001 FR-007).
 */
export interface ProtegeQuestionProposal {
  question: string;
  expectedConcepts: string[];
  difficulty: 'easy' | 'medium' | 'hard';
}

/**
 * Game/story content proposal (SPEC-001 FR-007, FR-008).
 */
export interface ContentProposal<T = unknown> {
  content: T;
  schemaVersion: string;
  metadata: {
    gradeLevel: string;
    subject: string;
    concepts: string[];
    estimatedDurationMs: number;
  };
}

/**
 * Factory function to create the configured AI provider.
 * The implementation is selected via environment variable.
 */
export function createAIProvider(): AIProvider {
  const providerName = process.env.AI_PROVIDER ?? 'mock';

  switch (providerName) {
    case 'openai':
      return createOpenAIProvider();
    case 'anthropic':
      return createAnthropicProvider();
    case 'mock':
    default:
      return createMockProvider();
  }
}

/**
 * Mock provider for local development and testing.
 * Never used in production.
 */
function createMockProvider(): AIProvider {
  return {
    name: 'mock',

    async generateStructured<T extends z.ZodTypeAny>(_prompt: string, schema: T) {
      // Return a valid default based on schema structure
      return schema.parse({}) as z.infer<T>;
    },

    async generateText(
      _prompt: string,
      _options?: { temperature?: number; maxTokens?: number; systemPrompt?: string }
    ) {
      return '[MOCK] AI response placeholder';
    },

    async extractFromImage(_imageBase64: string, _prompt: string) {
      return {
        problems: [
          {
            problemNumber: '1',
            printedEquation: '2 + 2 = ?',
            handwrittenWork: '',
            criticalSymbols: [
              { symbol: '+', confidence: 'high' },
              { symbol: '=', confidence: 'high' },
            ],
            diagramLabels: [],
            overallConfidence: 'high',
            rawJson: {},
          },
        ],
        processingTimeMs: 10,
      };
    },
  };
}

/**
 * OpenAI provider implementation (stub — replace with real implementation).
 */
function createOpenAIProvider(): AIProvider {
  // TODO: Implement with OpenAI SDK
  // Import only here, never in business logic
  throw new Error('OpenAI provider not implemented — set AI_PROVIDER=mock for local development');
}

/**
 * Anthropic provider implementation (stub — replace with real implementation).
 */
function createAnthropicProvider(): AIProvider {
  // TODO: Implement with Anthropic SDK
  throw new Error(
    'Anthropic provider not implemented — set AI_PROVIDER=mock for local development'
  );
}

/**
 * Internal verifier token for SymPy service (SPEC-001 D-016).
 * Used as planning header X-Verifier-Token so the service is not an unauthenticated compute endpoint.
 */
export function getVerifierToken(): string {
  const token = process.env.VERIFIER_TOKEN;
  if (!token) {
    throw new Error('VERIFIER_TOKEN environment variable is required');
  }
  return token;
}
