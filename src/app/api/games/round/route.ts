import { NextRequest, NextResponse } from 'next/server';
import { validateGameRound } from '@/lib/content/validator';
import { gameRoundSchema, type GameRound } from '@/lib/content/schemas';

// Validated concept problem bank (fallback)
// In production, this would be loaded from evals/golden-protege-transfer.json
const PROBLEM_BANK: Record<string, GameRound[]> = {
  'counting-to-20': [
    {
      conceptId: 'counting-to-20',
      gradeLevel: 'K',
      difficulty: 'Explorer',
      type: 'step_builder',
      payload: {
        problem: 'Count the apples: 🍎 🍎 🍎 🍎 🍎',
        expectedSteps: ['Count each apple: 1, 2, 3, 4, 5', 'There are 5 apples total'],
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'counting-to-20',
      gradeLevel: 'K',
      difficulty: 'Explorer',
      type: 'spot_the_bug',
      payload: {
        problem: 'Count the stars: ⭐ ⭐ ⭐ ⭐',
        correctSteps: ['Count each star: 1, 2, 3, 4', 'There are 4 stars total'],
        buggyStepIndex: 0,
        buggyStep: 'Count each star: 1, 2, 3, 5',
        bugType: 'arithmetic',
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'counting-to-20',
      gradeLevel: 'K',
      difficulty: 'Explorer',
      type: 'concept_matcher',
      payload: {
        concept: 'counting',
        pairs: [
          { left: '🍎 🍎 🍎', right: '3' },
          { left: '🍌 🍌', right: '2' },
          { left: '🍇 🍇 🍇 🍇', right: '4' },
        ],
        distractors: ['5', '1'],
        verificationType: 'multiple_choice',
      },
    },
  ],
  'addition-within-20': [
    {
      conceptId: 'addition-within-20',
      gradeLevel: '1',
      difficulty: 'Explorer',
      type: 'step_builder',
      payload: {
        problem: 'Add 7 + 5',
        expectedSteps: ['7 + 5 = 7 + 3 + 2', '= 10 + 2', '= 12'],
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'addition-within-20',
      gradeLevel: '1',
      difficulty: 'Explorer',
      type: 'spot_the_bug',
      payload: {
        problem: 'Add 8 + 6',
        correctSteps: ['8 + 6 = 8 + 2 + 4', '= 10 + 4', '= 14'],
        buggyStepIndex: 1,
        buggyStep: '= 10 + 3',
        bugType: 'arithmetic',
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'addition-within-20',
      gradeLevel: '1',
      difficulty: 'Explorer',
      type: 'concept_matcher',
      payload: {
        concept: 'addition',
        pairs: [
          { left: '5 + 3', right: '8' },
          { left: '7 + 6', right: '13' },
          { left: '9 + 4', right: '13' },
          { left: '8 + 8', right: '16' },
        ],
        distractors: ['12', '14', '15'],
        verificationType: 'multiple_choice',
      },
    },
  ],
  'multiplication-facts': [
    {
      conceptId: 'multiplication-facts',
      gradeLevel: '2',
      difficulty: 'Explorer',
      type: 'step_builder',
      payload: {
        problem: 'Calculate 6 × 7',
        expectedSteps: ['6 × 7 = 6 × 5 + 6 × 2', '= 30 + 12', '= 42'],
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'multiplication-facts',
      gradeLevel: '2',
      difficulty: 'Explorer',
      type: 'spot_the_bug',
      payload: {
        problem: 'Calculate 8 × 6',
        correctSteps: ['8 × 6 = 8 × 5 + 8 × 1', '= 40 + 8', '= 48'],
        buggyStepIndex: 2,
        buggyStep: '= 47',
        bugType: 'arithmetic',
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'multiplication-facts',
      gradeLevel: '2',
      difficulty: 'Explorer',
      type: 'concept_matcher',
      payload: {
        concept: 'multiplication',
        pairs: [
          { left: '6 × 7', right: '42' },
          { left: '8 × 8', right: '64' },
          { left: '9 × 6', right: '54' },
          { left: '7 × 8', right: '56' },
        ],
        distractors: ['48', '56', '63', '72'],
        verificationType: 'multiple_choice',
      },
    },
  ],
  'fraction-addition': [
    {
      conceptId: 'fraction-addition',
      gradeLevel: '3',
      difficulty: 'Explorer',
      type: 'step_builder',
      payload: {
        problem: 'Add 1/4 + 1/4',
        expectedSteps: ['1/4 + 1/4 = 2/4', '= 1/2'],
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'fraction-addition',
      gradeLevel: '3',
      difficulty: 'Explorer',
      type: 'spot_the_bug',
      payload: {
        problem: 'Add 1/3 + 1/6',
        correctSteps: ['1/3 + 1/6 = 2/6 + 1/6', '= 3/6', '= 1/2'],
        buggyStepIndex: 0,
        buggyStep: '1/3 + 1/6 = 2/9',
        bugType: 'operation',
        verificationType: 'ordered_steps',
      },
    },
    {
      conceptId: 'fraction-addition',
      gradeLevel: '3',
      difficulty: 'Explorer',
      type: 'concept_matcher',
      payload: {
        concept: 'fraction addition',
        pairs: [
          { left: '1/2 + 1/4', right: '3/4' },
          { left: '1/3 + 1/6', right: '1/2' },
          { left: '2/5 + 1/5', right: '3/5' },
          { left: '3/8 + 1/8', right: '1/2' },
        ],
        distractors: ['2/3', '4/5', '5/8'],
        verificationType: 'multiple_choice',
      },
    },
  ],
};

function getRandomProblem(conceptId: string, gradeLevel: string, difficulty: string): GameRound | null {
  const problems = PROBLEM_BANK[conceptId];
  if (!problems || problems.length === 0) return null;
  
  // Filter by grade and difficulty
  const filtered = problems.filter(p => 
    p.gradeLevel === gradeLevel && p.difficulty === difficulty
  );
  
  const pool = filtered.length > 0 ? filtered : problems;
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const conceptId = searchParams.get('concept_id');
    const gradeLevel = searchParams.get('grade_level') || 'K';
    const difficulty = searchParams.get('difficulty') || 'Explorer';
    const type = searchParams.get('type') as 'step_builder' | 'spot_the_bug' | 'concept_matcher' | null;

    if (!conceptId) {
      return NextResponse.json(
        { error: 'concept_id is required' },
        { status: 400 }
      );
    }

    // Try to get a validated problem from the bank
    let round = getRandomProblem(conceptId, gradeLevel, difficulty);
    
    // If type specified, filter by type
    if (round && type && round.type !== type) {
      const problems = PROBLEM_BANK[conceptId] || [];
      const typedProblems = problems.filter(p => p.type === type && p.gradeLevel === gradeLevel && p.difficulty === difficulty);
      if (typedProblems.length > 0) {
        round = typedProblems[Math.floor(Math.random() * typedProblems.length)];
      }
    }

    if (!round) {
      return NextResponse.json(
        { error: 'No validated problem found for this concept' },
        { status: 404 }
      );
    }

    // Validate the round through the pipeline (should pass since it's from the bank)
    const validation = await validateGameRound(round, { 
      maxRetries: 0, 
      fallbackToProblemBank: false 
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validated problem failed validation', details: validation.errors },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      round: validation.data,
      source: 'problem_bank',
    });

  } catch (error) {
    console.error('Error fetching game round:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
