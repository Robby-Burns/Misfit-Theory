import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { verify } from '@/lib/verification/client';
import type { GameRound } from '@/lib/content/schemas';

interface VerifyRequest {
  conceptId: string;
  type: 'step_builder' | 'spot_the_bug' | 'concept_matcher';
  answer: string | string[] | number;
  idempotencyKey: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as VerifyRequest;
    const { conceptId, type, answer, idempotencyKey } = body;

    if (!conceptId || !type || answer === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: conceptId, type, answer' },
        { status: 400 }
      );
    }

    // Fetch the validated round from the problem bank to get expected answer
    const roundResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ''}/api/games/round?concept_id=${conceptId}&type=${type}`);
    
    if (!roundResponse.ok) {
      return NextResponse.json(
        { error: 'Could not fetch validated round for verification' },
        { status: 500 }
      );
    }

    const roundData = await roundResponse.json();
    
    if (!roundData.success || !roundData.round) {
      return NextResponse.json(
        { error: 'No validated round available' },
        { status: 404 }
      );
    }

    const round = roundData.round as GameRound;

    // Verify based on game type
    let isCorrect = false;

    switch (type) {
      case 'step_builder': {
        const sbRound = round as GameRound & { type: 'step_builder' };
        const studentSteps = Array.isArray(answer) ? answer : [answer];
        const expectedSteps = sbRound.payload.expectedSteps;
        
        const verificationInput = {
          problem_id: `verify_${idempotencyKey}`,
          verification_type: 'ordered_steps' as const,
          student_answer: studentSteps.join('; '),
          expected_answer: expectedSteps.join('; '),
          metadata: { steps: expectedSteps },
        };
        
        const result = await verify(verificationInput);
        isCorrect = result.status === 'verified_correct';
        
        return NextResponse.json({
          success: true,
          verification: {
            status: result.status,
            feedback: result.feedback ?? (isCorrect ? 'Correct! Well done.' : 'Not quite right. Try again.'),
            canonical_form: result.canonical_form,
            expected_canonical: result.expected_canonical,
          },
        });
      }

      case 'spot_the_bug': {
        const stbRound = round as GameRound & { type: 'spot_the_bug' };
        const selectedIndex = typeof answer === 'number' ? answer : parseInt(String(answer), 10);
        const correctIndex = stbRound.payload.buggyStepIndex;
        
        isCorrect = selectedIndex === correctIndex;
        
        return NextResponse.json({
          success: true,
          verification: {
            status: isCorrect ? 'verified_correct' : 'verified_incorrect',
            feedback: isCorrect 
              ? `Correct! You found the ${stbRound.payload.bugType} bug in step ${correctIndex + 1}.`
              : 'That step is not the buggy one. Look more carefully!',
            canonical_form: String(selectedIndex),
            expected_canonical: String(correctIndex),
          },
        });
      }

      case 'concept_matcher': {
        const cmRound = round as GameRound & { type: 'concept_matcher'; payload: { pairs: Array<{ left: string; right: string }> } };
        const studentMatches = Array.isArray(answer) 
          ? (answer as unknown as Array<{ left: string; right: string }>) 
          : [];
        
        const correctPairs = cmRound.payload.pairs;
        const pairAnswers = correctPairs.map(p => `${p.left}=${p.right}`).join('; ');
        const studentPairAnswers = studentMatches.map(m => `${m.left}=${m.right}`).join('; ');
        
        const verificationInput = {
          problem_id: `verify_${idempotencyKey}`,
          verification_type: 'multiple_choice' as const,
          student_answer: studentPairAnswers,
          expected_answer: pairAnswers,
          metadata: { pairs: correctPairs },
        };
        
        const result = await verify(verificationInput);
        isCorrect = result.status === 'verified_correct';
        
        return NextResponse.json({
          success: true,
          verification: {
            status: result.status,
            feedback: result.feedback ?? (isCorrect ? 'Perfect! All matches are correct.' : 'Some matches are incorrect. Review and try again.'),
            canonical_form: result.canonical_form,
            expected_canonical: result.expected_canonical,
          },
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid game type' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Game verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
