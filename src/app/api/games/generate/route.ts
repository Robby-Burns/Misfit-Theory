import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { validateGameRound } from '@/lib/content/validator';
import type { GameRound } from '@/lib/content/schemas';

// AI Generation would happen here in production
// For now, we generate a structured round based on the concept and validate it

interface GenerateRequest {
  conceptId: string;
  gradeLevel: string;
  difficulty: 'Explorer' | 'Adventurer' | 'Challenger' | 'Studio';
  type: 'step_builder' | 'spot_the_bug' | 'concept_matcher';
  prompt?: string;
}

// Template generators for each game type
function generateStepBuilderRound(req: GenerateRequest): GameRound {
  const templates: Record<string, { problem: string; steps: string[] }> = {
    'counting-to-20': {
      problem: 'Count the objects shown',
      steps: ['Count each object one by one', 'State the total count'],
    },
    'addition-within-20': {
      problem: 'Add two numbers using make-ten strategy',
      steps: ['Break apart the second number to make ten', 'Add the ten and the remaining', 'State the final sum'],
    },
    'multiplication-facts': {
      problem: 'Multiply using distributive property',
      steps: ['Break the multiplication into known facts', 'Calculate each part', 'Add the partial products'],
    },
    'fraction-addition': {
      problem: 'Add fractions with like denominators',
      steps: ['Add the numerators', 'Keep the denominator the same', 'Simplify if needed'],
    },
    'decimal-place-value': {
      problem: 'Add decimals by aligning place values',
      steps: ['Line up the decimal points', 'Add each column from right to left', 'Place the decimal point in the answer'],
    },
    'ratios-and-rates': {
      problem: 'Solve a ratio problem using equivalent ratios',
      steps: ['Set up the ratio table', 'Find the multiplier', 'Calculate the missing value'],
    },
    'integer-operations': {
      problem: 'Add integers using a number line',
      steps: ['Start at the first number', 'Move right for positive, left for negative', 'Read the final position'],
    },
    'linear-equations': {
      problem: 'Solve a two-step linear equation',
      steps: ['Undo addition/subtraction first', 'Undo multiplication/division', 'Check the solution'],
    },
    'systems-of-equations': {
      problem: 'Solve a system of equations by substitution',
      steps: ['Solve one equation for one variable', 'Substitute into the other equation', 'Solve for the remaining variable', 'Back-substitute to find the first variable'],
    },
    'quadratic-functions': {
      problem: 'Find the vertex of a quadratic function',
      steps: ['Identify coefficients a, b, c', 'Calculate x-coordinate: -b/(2a)', 'Substitute to find y-coordinate', 'State the vertex (h, k)'],
    },
    'trigonometric-ratios': {
      problem: 'Find a missing side using trigonometric ratios',
      steps: ['Identify the known angle and side', 'Choose the correct trig ratio (sin/cos/tan)', 'Set up the equation', 'Solve for the unknown side'],
    },
    'derivatives': {
      problem: 'Find the derivative using power rule',
      steps: ['Identify each term', 'Apply power rule: bring down exponent, subtract 1', 'Simplify the expression'],
    },
  };

  const template = templates[req.conceptId] || templates['addition-within-20'];
  
  return {
    conceptId: req.conceptId,
    gradeLevel: req.gradeLevel,
    difficulty: req.difficulty,
    type: 'step_builder',
    payload: {
      problem: req.prompt || template.problem,
      expectedSteps: template.steps,
      verificationType: 'ordered_steps',
    },
    metadata: {
      generatedAt: new Date().toISOString(),
      generatorVersion: 'template-1.0',
      validationPassed: false,
      retryCount: 0,
      fallbackUsed: false,
    },
  };
}

function generateSpotTheBugRound(req: GenerateRequest): GameRound {
  const templates: Record<string, { problem: string; correctSteps: string[]; buggyStepIndex: number; buggyStep: string; bugType: 'arithmetic' | 'sign' | 'operation' | 'logic' | 'unit' }> = {
    'counting-to-20': {
      problem: 'Count the objects: 🍎 🍎 🍎 🍎',
      correctSteps: ['Count each apple: 1, 2, 3, 4', 'There are 4 apples total'],
      buggyStepIndex: 0,
      buggyStep: 'Count each apple: 1, 2, 3, 5',
      bugType: 'arithmetic',
    },
    'addition-within-20': {
      problem: 'Add 9 + 6 using make-ten',
      correctSteps: ['9 + 6 = 9 + 1 + 5', '= 10 + 5', '= 15'],
      buggyStepIndex: 1,
      buggyStep: '= 10 + 4',
      bugType: 'arithmetic',
    },
    'multiplication-facts': {
      problem: 'Multiply 7 × 8',
      correctSteps: ['7 × 8 = 7 × 5 + 7 × 3', '= 35 + 21', '= 56'],
      buggyStepIndex: 2,
      buggyStep: '= 55',
      bugType: 'arithmetic',
    },
    'fraction-addition': {
      problem: 'Add 2/5 + 1/5',
      correctSteps: ['2/5 + 1/5 = 3/5'],
      buggyStepIndex: 0,
      buggyStep: '2/5 + 1/5 = 3/10',
      bugType: 'operation',
    },
    'decimal-place-value': {
      problem: 'Add 1.25 + 0.75',
      correctSteps: ['1.25 + 0.75 = 2.00'],
      buggyStepIndex: 0,
      buggyStep: '1.25 + 0.75 = 1.100',
      bugType: 'arithmetic',
    },
  };

  const template = templates[req.conceptId] || templates['addition-within-20'];
  
  return {
    conceptId: req.conceptId,
    gradeLevel: req.gradeLevel,
    difficulty: req.difficulty,
    type: 'spot_the_bug',
    payload: {
      problem: req.prompt || template.problem,
      correctSteps: template.correctSteps,
      buggyStepIndex: template.buggyStepIndex,
      buggyStep: template.buggyStep,
      bugType: template.bugType,
      verificationType: 'ordered_steps',
    },
    metadata: {
      generatedAt: new Date().toISOString(),
      generatorVersion: 'template-1.0',
      validationPassed: false,
      retryCount: 0,
      fallbackUsed: false,
    },
  };
}

function generateConceptMatcherRound(req: GenerateRequest): GameRound {
  const templates: Record<string, { concept: string; pairs: Array<{ left: string; right: string }>; distractors: string[] }> = {
    'counting-to-20': {
      concept: 'counting',
      pairs: [
        { left: '🍎 🍎 🍎', right: '3' },
        { left: '🍌 🍌', right: '2' },
        { left: '🍇 🍇 🍇 🍇', right: '4' },
      ],
      distractors: ['5', '1'],
    },
    'addition-within-20': {
      concept: 'addition',
      pairs: [
        { left: '5 + 3', right: '8' },
        { left: '7 + 6', right: '13' },
        { left: '9 + 4', right: '13' },
        { left: '8 + 8', right: '16' },
      ],
      distractors: ['12', '14', '15'],
    },
    'multiplication-facts': {
      concept: 'multiplication',
      pairs: [
        { left: '6 × 7', right: '42' },
        { left: '8 × 8', right: '64' },
        { left: '9 × 6', right: '54' },
        { left: '7 × 8', right: '56' },
      ],
      distractors: ['48', '56', '63', '72'],
    },
    'fraction-addition': {
      concept: 'fraction addition',
      pairs: [
        { left: '1/2 + 1/4', right: '3/4' },
        { left: '1/3 + 1/6', right: '1/2' },
        { left: '2/5 + 1/5', right: '3/5' },
        { left: '3/8 + 1/8', right: '1/2' },
      ],
      distractors: ['2/3', '4/5', '5/8'],
    },
  };

  const template = templates[req.conceptId] || templates['addition-within-20'];
  
  return {
    conceptId: req.conceptId,
    gradeLevel: req.gradeLevel,
    difficulty: req.difficulty,
    type: 'concept_matcher',
    payload: {
      concept: req.prompt || template.concept,
      pairs: template.pairs,
      distractors: template.distractors,
      verificationType: 'multiple_choice',
    },
    metadata: {
      generatedAt: new Date().toISOString(),
      generatorVersion: 'template-1.0',
      validationPassed: false,
      retryCount: 0,
      fallbackUsed: false,
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as GenerateRequest;
    
    const { conceptId, gradeLevel, difficulty, type, prompt } = body;
    
    if (!conceptId || !gradeLevel || !difficulty || !type) {
      return NextResponse.json(
        { error: 'Missing required fields: conceptId, gradeLevel, difficulty, type' },
        { status: 400 }
      );
    }

    // Generate round based on type
    let round: GameRound;
    
    switch (type) {
      case 'step_builder':
        round = generateStepBuilderRound({ conceptId, gradeLevel, difficulty, type, prompt });
        break;
      case 'spot_the_bug':
        round = generateSpotTheBugRound({ conceptId, gradeLevel, difficulty, type, prompt });
        break;
      case 'concept_matcher':
        round = generateConceptMatcherRound({ conceptId, gradeLevel, difficulty, type, prompt });
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid game type' },
          { status: 400 }
        );
    }

    // Validate through the pipeline (with retries and fallback)
    const validation = await validateGameRound(round, {
      maxRetries: 2,
      fallbackToProblemBank: true,
    });

    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Failed to generate valid game round after retries', 
          details: validation.errors,
          fallbackUsed: validation.fallbackUsed,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      round: validation.data,
      source: validation.fallbackUsed ? 'problem_bank_fallback' : 'ai_generated',
      retryCount: validation.retryCount,
      fallbackUsed: validation.fallbackUsed,
    });

  } catch (error) {
    console.error('Error generating game round:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
