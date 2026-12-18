import { type NextRequest, NextResponse } from 'next/server';
import { validateGameRound } from '@/lib/content/validator';
import { type GameRound } from '@/lib/content/schemas';
import fs from 'node:fs/promises';
import path from 'node:path';

// Load and parse the validated problem bank from JSON
async function loadProblemBank(): Promise<Record<string, GameRound[]>> {
  const filePath = path.join(process.cwd(), 'evals', 'golden-protege-transfer.json');
  const fileContent = await fs.readFile(filePath, 'utf-8');
  const data = JSON.parse(fileContent);

  const problemBank: Record<string, GameRound[]> = {};

  for (const [conceptId, conceptData] of Object.entries(data.concepts)) {
    const concept = conceptData as {
      gradeLevel: string;
      subject: string;
      problems: {
        step_builder: Array<{ problem: string; expectedSteps: string[]; stepHints?: string[] }>;
        spot_the_bug: Array<{ problem: string; correctSteps: string[]; buggyStepIndex: number; buggyStep: string; bugType: 'arithmetic' | 'sign' | 'operation' | 'logic' | 'unit' }>;
        concept_matcher: Array<{ concept: string; pairs: Array<{ left: string; right: string }>; distractors?: string[] }>;
      };
    };

    const gradeLevel = concept.gradeLevel;
    const difficulty = 'Explorer'; // Default difficulty for bank problems

    const rounds: GameRound[] = [];

    // Transform step_builder problems
    for (const pb of concept.problems.step_builder) {
      rounds.push({
        conceptId,
        gradeLevel,
        difficulty: difficulty as 'Explorer' | 'Adventurer' | 'Challenger' | 'Studio',
        type: 'step_builder',
        payload: {
          problem: pb.problem,
          expectedSteps: pb.expectedSteps,
          stepHints: pb.stepHints,
          verificationType: 'ordered_steps',
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          generatorVersion: 'problem-bank-1.0',
          validationPassed: true,
          retryCount: 0,
          fallbackUsed: false,
        },
      });
    }

    // Transform spot_the_bug problems
    for (const pb of concept.problems.spot_the_bug) {
      rounds.push({
        conceptId,
        gradeLevel,
        difficulty: difficulty as 'Explorer' | 'Adventurer' | 'Challenger' | 'Studio',
        type: 'spot_the_bug',
        payload: {
          problem: pb.problem,
          correctSteps: pb.correctSteps,
          buggyStepIndex: pb.buggyStepIndex,
          buggyStep: pb.buggyStep,
          bugType: pb.bugType,
          verificationType: 'ordered_steps',
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          generatorVersion: 'problem-bank-1.0',
          validationPassed: true,
          retryCount: 0,
          fallbackUsed: false,
        },
      });
    }

    // Transform concept_matcher problems
    for (const pb of concept.problems.concept_matcher) {
      rounds.push({
        conceptId,
        gradeLevel,
        difficulty: difficulty as 'Explorer' | 'Adventurer' | 'Challenger' | 'Studio',
        type: 'concept_matcher',
        payload: {
          concept: pb.concept,
          pairs: pb.pairs,
          distractors: pb.distractors,
          verificationType: 'multiple_choice',
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          generatorVersion: 'problem-bank-1.0',
          validationPassed: true,
          retryCount: 0,
          fallbackUsed: false,
        },
      });
    }

    problemBank[conceptId] = rounds;
  }

  return problemBank;
}

// Cache the problem bank after first load
let problemBankCache: Record<string, GameRound[]> | null = null;

async function getProblemBank(): Promise<Record<string, GameRound[]>> {
  if (!problemBankCache) {
    problemBankCache = await loadProblemBank();
  }
  return problemBankCache;
}

function getRandomProblem(
  conceptId: string,
  gradeLevel: string,
  difficulty: string,
  type?: 'step_builder' | 'spot_the_bug' | 'concept_matcher'
): GameRound | null {
  const problems = problemBankCache?.[conceptId];
  if (!problems || problems.length === 0) return null;

  // Filter by grade and difficulty
  const filtered = problems.filter(
    (p) => p.gradeLevel === gradeLevel && p.difficulty === difficulty
  );

  // If type specified, filter by type
  const pool = type
    ? filtered.filter((p) => p.type === type)
    : filtered;

  const finalPool = pool.length > 0 ? pool : filtered;
  if (finalPool.length === 0) return null;

  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const conceptId = searchParams.get('concept_id');
    const gradeLevel = searchParams.get('grade_level') || 'K';
    const difficulty = searchParams.get('difficulty') || 'Explorer';
    const type = searchParams.get('type') as
      | 'step_builder'
      | 'spot_the_bug'
      | 'concept_matcher'
      | null;

    if (!conceptId) {
      return NextResponse.json(
        { error: 'concept_id is required' },
        { status: 400 }
      );
    }

    // Load problem bank
    await getProblemBank();

    // Try to get a validated problem from the bank
    const round = getRandomProblem(conceptId, gradeLevel, difficulty, type ?? undefined);

    if (!round) {
      return NextResponse.json(
        { error: 'No validated problem found for this concept' },
        { status: 404 }
      );
    }

    // Validate the round through the pipeline (should pass since it's from the bank)
    const validation = await validateGameRound(round, {
      maxRetries: 0,
      fallbackToProblemBank: false,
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
