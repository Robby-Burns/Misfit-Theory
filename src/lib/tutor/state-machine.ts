/**
 * Deterministic Tutor State Machine (S-1.4)
 * 
 * Server-side only — LLM cannot mutate state directly.
 * All transitions are enforced by this module.
 * 
 * States (7 + terminal):
 * - INDEPENDENT_ATTEMPT
 * - HINT_1_DIRECTION
 * - HINT_2_NARROW
 * - HINT_3_TARGETED
 * - PARALLEL_WORKED_EXAMPLE
 * - RETURN_TO_ORIGINAL
 * - TRANSFER_CHECK
 * - SESSION_COMPLETE
 * 
 * Early understanding fast-path: any state → TRANSFER_CHECK on correct answer
 * PARALLEL_WORKED_EXAMPLE requires explicit RETURN_TO_ORIGINAL before TRANSFER_CHECK
 */

export type TutorState =
  | 'INDEPENDENT_ATTEMPT'
  | 'HINT_1_DIRECTION'
  | 'HINT_2_NARROW'
  | 'HINT_3_TARGETED'
  | 'PARALLEL_WORKED_EXAMPLE'
  | 'RETURN_TO_ORIGINAL'
  | 'TRANSFER_CHECK'
  | 'SESSION_COMPLETE';

export type VerificationStatus =
  | 'verified_correct'
  | 'verified_incorrect'
  | 'syntax_error'
  | 'unverified_manual_review'
  | 'verification_unavailable';

export interface TutorSessionState {
  id: string;
  familyId: string;
  childId: string;
  conceptId: string | null;
  homeworkItemId: string | null;
  campaignId: string | null;
  state: TutorState;
  currentProblem: Record<string, unknown>;
  hintsUsed: number;
  parallelExampleActive: boolean;
  parallelProblemId: string | null;
  // Track incorrect attempts at current hint level for guard intervention
  incorrectAttemptsAtCurrentHintLevel: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ActionType =
  | 'SUBMIT_ATTEMPT'
  | 'REQUEST_HINT'
  | 'REQUEST_PARALLEL_EXAMPLE'
  | 'RETURN_TO_ORIGINAL'
  | 'SUBMIT_TRANSFER_CHECK'
  | 'COMPLETE_SESSION';

export interface StateTransition {
  from: TutorState;
  action: ActionType;
  to: TutorState;
  condition?: (ctx: TransitionContext) => boolean;
}

export interface TransitionContext {
  verificationStatus: VerificationStatus;
  isCorrect: boolean | null;
  hintsUsed: number;
  parallelExampleActive: boolean;
  retryCount: number;
  // New: incorrect attempts at current hint level for guard logic
  incorrectAttemptsAtCurrentHintLevel: number;
}

export interface TransitionResult {
  success: boolean;
  newState: TutorState;
  previousState: TutorState;
  reason: string;
  guardIntervention?: boolean;
  fallbackTemplate?: string;
}

/**
 * TransferCheckValidator interface/contract (D-012)
 * S-1.5 will implement this for concrete transfer check validation.
 * This interface defines the contract for validating transfer check problems.
 */
export interface TransferCheckValidator {
  /**
   * Generate a transfer check problem for the given concept.
   * Must be structurally distinct from the original problem (different numbers, same concept).
   */
  generateTransferProblem(
    conceptId: string,
    originalProblem: Record<string, unknown>,
    difficulty: 'Explorer' | 'Adventurer' | 'Challenger' | 'Studio'
  ): Promise<{
    problem: Record<string, unknown>;
    expectedAnswer: string;
    canonicalForm: string;
    metadata: {
      distinctFromOriginal: boolean;
      conceptId: string;
      difficulty: string;
    };
  }>;
  
  /**
   * Verify a transfer check answer using deterministic verification.
   */
  verifyTransferAnswer(
    answer: string,
    expectedAnswer: string,
    canonicalForm: string
  ): Promise<{
    status: VerificationStatus;
    feedback: string;
    canonicalForm: string;
    expectedCanonical: string;
  }>;
  
  /**
   * Check if two problems are structurally distinct (different numbers, same concept).
   */
  areProblemsDistinct(
    problem1: Record<string, unknown>,
    problem2: Record<string, unknown>
  ): boolean;
}

/**
 * Deterministic state transition table.
 * All transitions are explicit — no LLM-driven state changes.
 */
const TRANSITIONS: StateTransition[] = [
  // INDEPENDENT_ATTEMPT transitions
  { from: 'INDEPENDENT_ATTEMPT', action: 'SUBMIT_ATTEMPT', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.isCorrect === true },
  { from: 'INDEPENDENT_ATTEMPT', action: 'SUBMIT_ATTEMPT', to: 'HINT_1_DIRECTION', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' },
  { from: 'INDEPENDENT_ATTEMPT', action: 'SUBMIT_ATTEMPT', to: 'INDEPENDENT_ATTEMPT', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
  { from: 'INDEPENDENT_ATTEMPT', action: 'REQUEST_HINT', to: 'HINT_1_DIRECTION' },
  { from: 'INDEPENDENT_ATTEMPT', action: 'REQUEST_PARALLEL_EXAMPLE', to: 'PARALLEL_WORKED_EXAMPLE' },

  // HINT_1_DIRECTION transitions
  { from: 'HINT_1_DIRECTION', action: 'SUBMIT_ATTEMPT', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.isCorrect === true },
  { from: 'HINT_1_DIRECTION', action: 'SUBMIT_ATTEMPT', to: 'HINT_2_NARROW', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' },
  { from: 'HINT_1_DIRECTION', action: 'SUBMIT_ATTEMPT', to: 'HINT_1_DIRECTION', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
  { from: 'HINT_1_DIRECTION', action: 'REQUEST_HINT', to: 'HINT_2_NARROW' },
  { from: 'HINT_1_DIRECTION', action: 'REQUEST_PARALLEL_EXAMPLE', to: 'PARALLEL_WORKED_EXAMPLE' },

  // HINT_2_NARROW transitions
  { from: 'HINT_2_NARROW', action: 'SUBMIT_ATTEMPT', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.isCorrect === true },
  { from: 'HINT_2_NARROW', action: 'SUBMIT_ATTEMPT', to: 'HINT_3_TARGETED', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' },
  { from: 'HINT_2_NARROW', action: 'SUBMIT_ATTEMPT', to: 'HINT_2_NARROW', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
  { from: 'HINT_2_NARROW', action: 'REQUEST_HINT', to: 'HINT_3_TARGETED' },
  { from: 'HINT_2_NARROW', action: 'REQUEST_PARALLEL_EXAMPLE', to: 'PARALLEL_WORKED_EXAMPLE' },

  // HINT_3_TARGETED transitions
  { from: 'HINT_3_TARGETED', action: 'SUBMIT_ATTEMPT', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.isCorrect === true },
  { from: 'HINT_3_TARGETED', action: 'SUBMIT_ATTEMPT', to: 'PARALLEL_WORKED_EXAMPLE', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' && ctx.retryCount >= 2 },
  { from: 'HINT_3_TARGETED', action: 'SUBMIT_ATTEMPT', to: 'HINT_3_TARGETED', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' && ctx.retryCount < 2 },
  { from: 'HINT_3_TARGETED', action: 'SUBMIT_ATTEMPT', to: 'HINT_3_TARGETED', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
  { from: 'HINT_3_TARGETED', action: 'REQUEST_HINT', to: 'PARALLEL_WORKED_EXAMPLE' },
  { from: 'HINT_3_TARGETED', action: 'REQUEST_PARALLEL_EXAMPLE', to: 'PARALLEL_WORKED_EXAMPLE' },

  // PARALLEL_WORKED_EXAMPLE transitions (must RETURN_TO_ORIGINAL first)
  { from: 'PARALLEL_WORKED_EXAMPLE', action: 'RETURN_TO_ORIGINAL', to: 'RETURN_TO_ORIGINAL' },
  { from: 'PARALLEL_WORKED_EXAMPLE', action: 'SUBMIT_ATTEMPT', to: 'PARALLEL_WORKED_EXAMPLE' }, // Practice attempts stay in parallel
  { from: 'PARALLEL_WORKED_EXAMPLE', action: 'REQUEST_HINT', to: 'PARALLEL_WORKED_EXAMPLE' },

  // RETURN_TO_ORIGINAL transitions
  { from: 'RETURN_TO_ORIGINAL', action: 'SUBMIT_ATTEMPT', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.isCorrect === true },
  { from: 'RETURN_TO_ORIGINAL', action: 'SUBMIT_ATTEMPT', to: 'RETURN_TO_ORIGINAL', condition: (ctx) => ctx.isCorrect === false && ctx.verificationStatus !== 'syntax_error' },
  { from: 'RETURN_TO_ORIGINAL', action: 'SUBMIT_ATTEMPT', to: 'RETURN_TO_ORIGINAL', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
  { from: 'RETURN_TO_ORIGINAL', action: 'REQUEST_HINT', to: 'RETURN_TO_ORIGINAL' },

  // TRANSFER_CHECK transitions
  { from: 'TRANSFER_CHECK', action: 'SUBMIT_TRANSFER_CHECK', to: 'SESSION_COMPLETE', condition: (ctx) => ctx.isCorrect === true },
  { from: 'TRANSFER_CHECK', action: 'SUBMIT_TRANSFER_CHECK', to: 'INDEPENDENT_ATTEMPT', condition: (ctx) => ctx.isCorrect === false }, // Remediation loop
  { from: 'TRANSFER_CHECK', action: 'SUBMIT_TRANSFER_CHECK', to: 'TRANSFER_CHECK', condition: (ctx) => ctx.verificationStatus === 'syntax_error' },
];

/**
 * Fallback Socratic templates for TUTOR_GUARD_INTERVENED (after 2 retries)
 * Used when LLM generation fails or is blocked by answer-leak guard
 */
export const FALLBACK_SOCRATIC_TEMPLATES: Record<TutorState, string> = {
  INDEPENDENT_ATTEMPT: "What do you notice about the problem? What's the first step you'd try?",
  HINT_1_DIRECTION: "Think about what operation might help here. Can you identify the key numbers?",
  HINT_2_NARROW: "Look at the structure — is there a pattern or rule that applies? What would be the next logical step?",
  HINT_3_TARGETED: "Let's break it down: what specific calculation or transformation is needed right now?",
  PARALLEL_WORKED_EXAMPLE: "Here's a similar problem with different numbers. Work through it step by step.",
  RETURN_TO_ORIGINAL: "Now apply what you learned to the original problem. What's your first move?",
  TRANSFER_CHECK: "Show me you can solve a new problem of the same type on your own.",
  SESSION_COMPLETE: "Great work! You've mastered this concept.",
};

/**
 * Answer-leak guard: detects if response contains canonical answer or equivalent forms
 * Checks: canonical/decimal/fraction/LaTeX/symbolic-equivalence/number-word
 * @param response - The response to check (e.g., LLM output or user input)
 * @param canonicalAnswer - The correct answer to protect
 * @param currentState - The current tutor state (guard only active in protected states)
 */
export function checkAnswerLeak(
  response: string,
  canonicalAnswer: string,
  currentState: TutorState
): boolean {
  // Guard only active in protected states
  if (!isProtectedState(currentState)) return false;
  
  // Preserve spaces for number word parsing
  const responseForNumberWords = response.trim().toLowerCase().replace(/-/g, ' ').replace(/[()]/g, '');
  const canonicalForNumberWords = canonicalAnswer.trim().toLowerCase().replace(/-/g, ' ').replace(/[()]/g, '');
  
  const normalizedResponse = normalizeForComparison(response);
  const normalizedCanonical = normalizeForComparison(canonicalAnswer);
  
  // Direct match
  if (normalizedResponse === normalizedCanonical) return true;
  
  // Decimal equivalence
  const responseDecimal = parseFloat(normalizedResponse);
  const canonicalDecimal = parseFloat(normalizedCanonical);
  if (!isNaN(responseDecimal) && !isNaN(canonicalDecimal)) {
    if (Math.abs(responseDecimal - canonicalDecimal) < 1e-9) return true;
  }
  
  // Fraction equivalence (simple check)
  if (normalizedResponse.includes('/') && normalizedCanonical.includes('/')) {
    const [rn, rd] = normalizedResponse.split('/').map(Number);
    const [cn, cd] = normalizedCanonical.split('/').map(Number);
    if (!isNaN(rn) && !isNaN(rd) && !isNaN(cn) && !isNaN(cd) && rd !== 0 && cd !== 0) {
      if (Math.abs(rn/rd - cn/cd) < 1e-9) return true;
    }
  }
  
  // Mixed fraction/decimal equivalence
  if ((normalizedResponse.includes('/') && !isNaN(canonicalDecimal)) ||
      (normalizedCanonical.includes('/') && !isNaN(responseDecimal))) {
    const fracVal = normalizedResponse.includes('/') 
      ? (() => { const [n, d] = normalizedResponse.split('/').map(Number); return !isNaN(n) && !isNaN(d) && d !== 0 ? n/d : NaN; })()
      : (() => { const [n, d] = normalizedCanonical.split('/').map(Number); return !isNaN(n) && !isNaN(d) && d !== 0 ? n/d : NaN; })();
    const decVal = normalizedResponse.includes('/') ? canonicalDecimal : responseDecimal;
    if (!isNaN(fracVal) && !isNaN(decVal) && Math.abs(fracVal - decVal) < 1e-9) return true;
  }
  
  // LaTeX/symbolic equivalence (basic)
  const latexNormalized = (s: string) => s
    .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2')
    .replace(/\\sqrt\{(\d+)\}/g, 'sqrt($1)')
    .replace(/\\sqrt\[(\d+)\]\{(\d+)\}/g, 'root($2,$1)')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pm/g, '+-')
    .replace(/\\mp/g, '-+')
    .replace(/\s+/g, '')
    .replace(/[()]/g, ''); // Also normalize parentheses for LaTeX
  if (latexNormalized(normalizedResponse) === latexNormalized(normalizedCanonical)) return true;
  
  // Number word equivalence (extended to hundreds) - use space-preserving versions
  const numberWords: Record<string, string> = {
    'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
    'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
    'ten': '10', 'eleven': '11', 'twelve': '12', 'thirteen': '13',
    'fourteen': '14', 'fifteen': '15', 'sixteen': '16', 'seventeen': '17',
    'eighteen': '18', 'nineteen': '19', 'twenty': '20',
    'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60',
    'seventy': '70', 'eighty': '80', 'ninety': '90',
    'hundred': '100', 'thousand': '1000'
  };
  
  // Check simple word-to-number mappings (using space-preserving versions)
  for (const [word, num] of Object.entries(numberWords)) {
    if (responseForNumberWords === word && canonicalForNumberWords === num) return true;
    if (responseForNumberWords === num && canonicalForNumberWords === word) return true;
  }
  
  // Check compound number words (e.g., "twenty one" = "21")
  const compoundResponse = parseCompoundNumberWords(responseForNumberWords);
  const compoundCanonical = parseCompoundNumberWords(canonicalForNumberWords);
  
  // Also check if one is a number word compound and the other is a digit string
  const responseAsNumber = parseNumberString(normalizedResponse);
  const canonicalAsNumber = parseNumberString(normalizedCanonical);
  
  if (compoundResponse !== null && compoundCanonical !== null) {
    if (compoundResponse === compoundCanonical) return true;
  }
  if (compoundResponse !== null && canonicalAsNumber !== null) {
    if (compoundResponse === canonicalAsNumber) return true;
  }
  if (responseAsNumber !== null && compoundCanonical !== null) {
    if (responseAsNumber === compoundCanonical) return true;
  }
  
  // Symbolic equivalence via SymPy (placeholder - requires S-1.2 verifier integration)
  // This would call the SymPy verifier for algebraic equivalence
  // e.g., "x + 2 = 5" ≡ "x = 3" or "2*x" ≡ "x*2"
  if (checkSymbolicEquivalence(normalizedResponse, normalizedCanonical)) return true;
  
  return false;
}

/**
 * Parse a string as a number (handles both digit strings and number words)
 * Returns the numeric value or null
 */
function parseNumberString(s: string): number | null {
  // Try parsing as a simple number first
  const asNumber = parseFloat(s);
  if (!isNaN(asNumber)) return asNumber;
  
  // Try parsing as compound number words (need space-preserved version)
  return null; // Handled separately with space-preserved strings
}

/**
 * Parse compound number words like "twenty one", "one hundred twenty three"
 * Returns the numeric value or null if not a valid number word expression
 */
function parseCompoundNumberWords(words: string): number | null {
  const tokens = words.trim().split(/\s+/);
  if (tokens.length === 0) return null;
  
  let total = 0;
  let current = 0;
  
  const numberWords: Record<string, number> = {
    'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4,
    'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
    'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13,
    'fourteen': 14, 'fifteen': 15, 'sixteen': 16, 'seventeen': 17,
    'eighteen': 18, 'nineteen': 19, 'twenty': 20,
    'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60,
    'seventy': 70, 'eighty': 80, 'ninety': 90,
  };
  
  const multipliers: Record<string, number> = {
    'hundred': 100,
    'thousand': 1000,
  };
  
  for (const token of tokens) {
    if (token in numberWords) {
      current += numberWords[token];
    } else if (token in multipliers) {
      if (current === 0) current = 1; // "hundred" = "one hundred"
      current *= multipliers[token];
      total += current;
      current = 0;
    } else {
      return null; // Not a number word
    }
  }
  
  return total + current;
}

/**
 * Symbolic equivalence check using SymPy (placeholder for S-1.2 integration)
 * In production, this would call the S-1.2 deterministic verifier
 * For now, handles basic algebraic equivalences
 */
function checkSymbolicEquivalence(response: string, canonical: string): boolean {
  // Basic commutative property checks
  // a + b ≡ b + a, a * b ≡ b * a
  const commutativeAdd = /^(.+)\+(.+)$/;
  const commutativeMul = /^(.+)\*(.+)$/;
  
  const responseAdd = response.match(commutativeAdd);
  const canonicalAdd = canonical.match(commutativeAdd);
  if (responseAdd && canonicalAdd) {
    const [, r1, r2] = responseAdd;
    const [, c1, c2] = canonicalAdd;
    if ((r1 === c1 && r2 === c2) || (r1 === c2 && r2 === c1)) return true;
  }
  
  const responseMul = response.match(commutativeMul);
  const canonicalMul = canonical.match(commutativeMul);
  if (responseMul && canonicalMul) {
    const [, r1, r2] = responseMul;
    const [, c1, c2] = canonicalMul;
    if ((r1 === c1 && r2 === c2) || (r1 === c2 && r2 === c1)) return true;
  }
  
  // Basic equation solving equivalence: "x+2=5" ≡ "x=3"
  const equationPattern = /^(.+)=(.+)$/;
  const respEq = response.match(equationPattern);
  const canonEq = canonical.match(equationPattern);
  if (respEq && canonEq) {
    // For now, just check if both sides are equivalent after normalization
    // Full equation solving would require SymPy
    const [, rl, rr] = respEq;
    const [, cl, cr] = canonEq;
    if (rl === cl && rr === cr) return true;
    if (rl === cr && rr === cl) return true;
  }
  
  return false;
}

function normalizeForComparison(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, '').replace(/[()]/g, '');
}

/**
 * Sanitize user input: 2000-char hard cap + prompt-injection patterns
 */
export function sanitizeInput(input: string): { sanitized: string; truncated: boolean; violations: string[] } {
  const violations: string[] = [];
  let sanitized = input;
  
  // 2000-char hard cap
  if (sanitized.length > 2000) {
    sanitized = sanitized.slice(0, 2000);
    violations.push('TRUNCATED_2000_CHARS');
  }
  
  // Prompt injection patterns (basic)
  const injectionPatterns = [
    /ignore\s+previous\s+instructions/i,
    /system\s+prompt/i,
    /you\s+are\s+now/i,
    /forget\s+everything/i,
    /<\/prompt>/i,
    /###\s*instruction/i,
    /as\s+an\s+ai/i,
    /pretend\s+to\s+be/i,
    /roleplay/i,
    /DAN/i,
  ];
  
  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitized)) {
      violations.push('PROMPT_INJECTION_DETECTED');
      // Neutralize by replacing with placeholder
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    }
  }
  
  return { sanitized, truncated: sanitized.length !== input.length, violations };
}

/**
 * Core state machine transition function.
 * Returns new state and metadata — never mutates input.
 */
export function transitionState(
  currentState: TutorState,
  action: ActionType,
  context: TransitionContext
): TransitionResult {
  // Find matching transition
  const matchingTransitions = TRANSITIONS.filter(t => t.from === currentState && t.action === action);
  
  if (matchingTransitions.length === 0) {
    return {
      success: false,
      newState: currentState,
      previousState: currentState,
      reason: `No transition defined for ${currentState} + ${action}`,
    };
  }
  
  // Evaluate conditions in order (first match wins)
  for (const transition of matchingTransitions) {
    if (!transition.condition || transition.condition(context)) {
      const guardIntervention = shouldTriggerGuard(currentState, context);
      return {
        success: true,
        newState: transition.to,
        previousState: currentState,
        reason: `Transition: ${currentState} --${action}--> ${transition.to}`,
        guardIntervention,
        fallbackTemplate: guardIntervention ? FALLBACK_SOCRATIC_TEMPLATES[transition.to] : undefined,
      };
    }
  }
  
  // No condition matched — stay in current state
  return {
    success: false,
    newState: currentState,
    previousState: currentState,
    reason: `No matching condition for ${currentState} + ${action}`,
  };
}

/**
 * Determines if TUTOR_GUARD should intervene (after 2 incorrect attempts at current hint level)
 * Uses incorrectAttemptsAtCurrentHintLevel instead of hintsUsed/retryCount
 */
function shouldTriggerGuard(currentState: TutorState, context: TransitionContext): boolean {
  // Guard triggers after 2 incorrect attempts at HINT_3_TARGETED when submitting incorrect attempt
  if (currentState === 'HINT_3_TARGETED' && context.incorrectAttemptsAtCurrentHintLevel >= 2 && context.isCorrect === false) {
    return true;
  }
  return false;
}

/**
 * Determines the next hint level for a given state.
 * Returns null if no more hints available (should go to PARALLEL_WORKED_EXAMPLE)
 */
export function getNextHintLevel(currentState: TutorState): TutorState | null {
  const hintProgression: Record<TutorState, TutorState | null> = {
    INDEPENDENT_ATTEMPT: 'HINT_1_DIRECTION',
    HINT_1_DIRECTION: 'HINT_2_NARROW',
    HINT_2_NARROW: 'HINT_3_TARGETED',
    HINT_3_TARGETED: 'PARALLEL_WORKED_EXAMPLE',
    PARALLEL_WORKED_EXAMPLE: null,
    RETURN_TO_ORIGINAL: null,
    TRANSFER_CHECK: null,
    SESSION_COMPLETE: null,
  };
  return hintProgression[currentState] ?? null;
}

/**
 * Validates that a state is a protected state (answer-leak guard applies)
 */
export function isProtectedState(state: TutorState): boolean {
  return ['INDEPENDENT_ATTEMPT', 'HINT_1_DIRECTION', 'HINT_2_NARROW', 'HINT_3_TARGETED'].includes(state);
}

/**
 * Validates that PARALLEL_WORKED_EXAMPLE requires explicit RETURN_TO_ORIGINAL
 */
export function requiresReturnToOriginal(state: TutorState): boolean {
  return state === 'PARALLEL_WORKED_EXAMPLE';
}

/**
 * Checks if session is in a terminal state
 */
export function isTerminalState(state: TutorState): boolean {
  return state === 'SESSION_COMPLETE';
}

/**
 * Gets all valid actions for a given state
 */
export function getValidActions(state: TutorState): ActionType[] {
  const actionMap: Record<TutorState, ActionType[]> = {
    INDEPENDENT_ATTEMPT: ['SUBMIT_ATTEMPT', 'REQUEST_HINT', 'REQUEST_PARALLEL_EXAMPLE'],
    HINT_1_DIRECTION: ['SUBMIT_ATTEMPT', 'REQUEST_HINT', 'REQUEST_PARALLEL_EXAMPLE'],
    HINT_2_NARROW: ['SUBMIT_ATTEMPT', 'REQUEST_HINT', 'REQUEST_PARALLEL_EXAMPLE'],
    HINT_3_TARGETED: ['SUBMIT_ATTEMPT', 'REQUEST_HINT', 'REQUEST_PARALLEL_EXAMPLE'],
    PARALLEL_WORKED_EXAMPLE: ['SUBMIT_ATTEMPT', 'REQUEST_HINT', 'RETURN_TO_ORIGINAL'],
    RETURN_TO_ORIGINAL: ['SUBMIT_ATTEMPT', 'REQUEST_HINT'],
    TRANSFER_CHECK: ['SUBMIT_TRANSFER_CHECK'],
    SESSION_COMPLETE: ['COMPLETE_SESSION'],
  };
  return actionMap[state] ?? [];
}
