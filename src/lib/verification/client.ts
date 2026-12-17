/**
 * Verification Client (S-1.2 integration)
 * 
 * Calls the Python SymPy verification service via subprocess.
 * Provides TypeScript types matching the Python schemas.
 */

import { spawn } from 'node:child_process';

export type VerificationType =
  | 'numeric_equality'
  | 'symbolic_equivalence'
  | 'equation_solution_set'
  | 'inequality'
  | 'polynomial_factoring'
  | 'unit_conversion'
  | 'multiple_choice'
  | 'ordered_steps';

export type VerificationStatus =
  | 'verified_correct'
  | 'verified_incorrect'
  | 'unverified_manual_review'
  | 'verification_unavailable'
  | 'syntax_error';

export interface VerificationInput {
  problem_id: string;
  verification_type: VerificationType;
  student_answer: string;
  expected_answer?: string;
  metadata?: Record<string, unknown>;
  tolerance?: number;
  variables?: string[];
  variable?: string;
  domain?: 'real' | 'complex' | 'integer' | 'rational';
  from_unit?: string;
  to_unit?: string;
  choices?: string[];
  correct_choice_index?: number;
  expected_steps?: string[];
  allow_partial_credit?: boolean;
}

export interface VerificationResult {
  problem_id: string;
  verification_type: VerificationType;
  status: VerificationStatus;
  is_correct: boolean | null;
  canonical_form: string | null;
  expected_canonical: string | null;
  feedback: string | null;
  error_details: string | null;
  latency_ms: number;
}

export interface BatchVerificationRequest {
  problems: VerificationInput[];
  request_id?: string;
}

export interface BatchVerificationResponse {
  results: VerificationResult[];
  request_id: string | null;
  total_latency_ms: number;
}

const VERIFIER_SCRIPT_PATH = process.env.VERIFIER_SCRIPT_PATH ?? 'services/verifier/main.py';
const VERIFIER_TIMEOUT_MS = parseInt(process.env.VERIFIER_TIMEOUT_MS ?? '5000', 10);

function runVerifier(input: VerificationInput | VerificationInput[]): Promise<VerificationResult | VerificationResult[]> {
  return new Promise((resolve, reject) => {
    const isBatch = Array.isArray(input);
    const inputData = isBatch ? input : [input];
    
    const child = spawn('python3', ['-m', 'services.verifier.main'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      reject(new Error(`Verification timeout after ${VERIFIER_TIMEOUT_MS}ms`));
    }, VERIFIER_TIMEOUT_MS);

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timeout);
      if (timedOut) return;

      if (code !== 0) {
        reject(new Error(`Verifier exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout.trim());
        resolve(isBatch ? result : result[0]);
      } catch (e) {
        reject(new Error(`Failed to parse verifier output: ${stdout}`));
      }
    });

    child.on('error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`Failed to spawn verifier: ${err.message}`));
    });

    child.stdin.write(JSON.stringify(inputData));
    child.stdin.end();
  });
}

export async function verify(input: VerificationInput): Promise<VerificationResult> {
  const result = await runVerifier(input);
  return result as VerificationResult;
}

export async function verifyBatch(request: BatchVerificationRequest): Promise<BatchVerificationResponse> {
  const results = await runVerifier(request.problems);
  return {
    results: results as VerificationResult[],
    request_id: request.request_id ?? null,
    total_latency_ms: (results as VerificationResult[]).reduce((sum, r) => sum + r.latency_ms, 0),
  };
}

/**
 * Determine verification type from problem context (heuristic)
 */
export function inferVerificationType(problemText: string, expectedAnswer?: string): VerificationType {
  // Simple heuristics - can be enhanced
  if (expectedAnswer && /^[\d\s+\-*/().]+$/.test(expectedAnswer)) {
    // Contains only numbers and basic operators -> numeric
    return 'numeric_equality';
  }
  if (problemText.includes('factor') || problemText.includes('expand')) {
    return 'polynomial_factoring';
  }
  if (problemText.includes('convert') || problemText.includes('unit')) {
    return 'unit_conversion';
  }
  if (problemText.match(/[<>]=?/)) {
    return 'inequality';
  }
  if (expectedAnswer && expectedAnswer.includes(',')) {
    return 'equation_solution_set';
  }
  // Default to numeric equality
  return 'numeric_equality';
}

/**
 * AI_DEGRADED_FALLBACK: Deterministic SymPy verification fallback
 * Used when LLM/guard violations occur - returns basic verification
 */
export async function fallbackVerify(
  studentAnswer: string,
  expectedAnswer: string,
  problemId: string
): Promise<VerificationResult> {
  // Simple deterministic comparison for fallback
  const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
  const studentNorm = normalize(studentAnswer);
  const expectedNorm = normalize(expectedAnswer);
  
  let status: VerificationStatus = 'verified_incorrect';
  let isCorrect = false;
  
  if (studentNorm === expectedNorm) {
    status = 'verified_correct';
    isCorrect = true;
  } else {
    // Try numeric comparison
    const studentNum = parseFloat(studentNorm);
    const expectedNum = parseFloat(expectedNorm);
    if (!isNaN(studentNum) && !isNaN(expectedNum) && Math.abs(studentNum - expectedNum) < 1e-10) {
      status = 'verified_correct';
      isCorrect = true;
    }
  }
  
  return {
    problem_id: problemId,
    verification_type: 'numeric_equality',
    status,
    is_correct: isCorrect,
    canonical_form: studentNorm,
    expected_canonical: expectedNorm,
    feedback: isCorrect ? 'Correct!' : 'Incorrect. Try again.',
    error_details: null,
    latency_ms: 1,
  };
}
