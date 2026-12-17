# Checker Handoff — S-2.2 Content Validation Pipeline & First 3 Modular React Game Engines

**Story ID:** S-2.2
**Checker Model:** antigravity/gemini-4-hydrogen
**Builder Model:** opencode/tidepool-alpha
**Independence Verified:** ✓ Different models
**Date:** 2026-12-16
**Verdict:** **FAILED** — Critical integration bug in SymPy verification format; fallback bank not loaded from JSON; games not integrated into LearningWorkspace

---

## Executive Summary

The S-2.2 implementation has solid foundations: Zod schemas, 4-stage validation pipeline, 3 game engines with clean UI, GameRoundWrapper for DOM purity, and a validated problem bank (JSON). All 323 tests pass, build succeeds, typecheck passes.

**However, three critical issues block PASS:**

1. **SymPy verification format mismatch** — `validator.ts` joins steps with `" -> "` but `OrderedStepsValidator` expects `"; "` or newlines. This causes ALL step_builder/spot_the_bug validations to fail in production.
2. **Fallback problem bank not loaded from JSON** — `/api/games/round` uses hardcoded `PROBLEM_BANK` instead of loading `evals/golden-protege-transfer.json`.
3. **Games not integrated into LearningWorkspace** — Game engines exist as components but no page/route renders them inside the workspace; mastery evidence flow from games to Mastery Engine is untested.

Additional issues: 4 lint errors in `validator.ts`, ConceptMatcher drag-drop accessibility gaps, ConceptMatcher right-column items not keyboard-focusable.

---

## Acceptance Criteria Verification

| AC | Criterion | Status | Evidence |
|----|-----------|--------|----------|
| **AC-2.2.1** | Every AI-generated round passes Zod, curriculum, SymPy, transfer distinctness | **FAIL** | Zod ✓, Curriculum ✓, Transfer distinctness ✓, **SymPy verification format bug causes false failures** |
| **AC-2.2.2** | 3 engines render cleanly in LearningWorkspace, write mastery evidence | **FAIL** | Engines render cleanly in isolation ✓, **No integration into LearningWorkspace**, **No mastery evidence wiring from games** |
| Failure: Unverified questions discarded, max 2 retries | **PASS** | Pipeline enforces `maxRetries: 2`, retries on each stage failure, then fallback |
| Failure: Generation failure falls back to validated bank | **PARTIAL** | Fallback logic exists but bank not loaded from JSON; hardcoded bank only covers 4 concepts |

---

## Checker Lenses Applied

### 1. Boundary — Input limits, empty handling, unknown types, thresholds
- **Zod schemas**: Enforce min/max steps (2-10), min/max pairs (3-8), min/max distractors (0-4) ✓
- **Grade level regex**: `^(K|[1-9]|1[0-2])$` rejects invalid grades ✓
- **Difficulty enum**: 4 values only ✓
- **BuggyStepIndex**: Validated against correctSteps length in transfer check only; Zod allows any int ≥ 0 — **gap: no upper bound check**
- **Empty strings**: Zod `.min(1)` on all string fields ✓

### 2. Security — No eval/exec, injection, DoS, auth bypass, child_id isolation
- **No eval/exec** in TypeScript code ✓
- **SymPy subprocess**: 5s timeout, stdin JSON only, no shell injection ✓
- **childId isolation**: Mastery engine uses `familyId + childId` scoping; recovery keys include `childId` ✓
- **Idempotency keys**: Generated per-submission, prevent replay ✓
- **Rate limiting**: Not implemented at API level — **gap for DoS**

### 3. Failure Paths — Validation rejection, retry limit, fallback, DB errors
- **Zod failure** → retry (max 2) → fallback ✓
- **Curriculum mismatch** → retry (max 2) → fallback ✓
- **SymPy verification failure** → retry (max 2) → fallback ✓
- **Transfer distinctness failure** → retry (max 2) → fallback ✓
- **Fallback bank**: Returns static step_builder round for any concept — **gap: only returns step_builder, ignores requested type**
- **DB errors**: Mastery engine uses try/catch, logs, returns structured errors ✓

### 4. Skeptic — Independently verify builder's claims
| Claim | Verification |
|-------|--------------|
| Zod schemas cover all 3 types | ✓ Confirmed: step_builder, spot_the_bug, concept_matcher |
| Curriculum check against seeded aliases | ✓ 13 grade levels (K-12), 22 aliases, case-insensitive match |
| SymPy deterministic verification | **FAIL** — Format mismatch breaks it |
| Transfer distinctness beyond digit swaps | ✓ `checkTransferDistinctness` compares structure + sorted numbers |
| Max 2 retries before fallback | ✓ `DEFAULT_VALIDATION_CONFIG.maxRetries = 2` |
| Validated static problem bank (8 concepts × 3 types) | ✓ JSON has 8 concepts × 3 types; **route doesn't load it** |

### 5. Red Team — Adversarial tests

| Attack | Expected | Actual | Test Location |
|--------|----------|--------|---------------|
| Invalid Zod (missing fields, wrong types) | Rejected at Stage 1 | ✓ Rejected | `validator.test.ts:90-133` |
| Curriculum mismatch (Grade 5 child, K concept) | Rejected at Stage 2 | ✓ Rejected | `validator.test.ts:212-229` |
| Wrong answer (SymPy fails) | Rejected at Stage 3 | **Mock only** — real SymPy would fail due to format bug | `validator.test.ts:232-289` (mocked) |
| Transfer: digit-swap only (e.g., `3+5=8` vs `5+3=8`) | Rejected at Stage 4 | ✓ Rejected | `validator.test.ts:313-332` |
| Retry bypass (3rd attempt without fallback) | Rejected | ✓ `retryCount=3` then fails if no fallback | `validator.test.ts:416-432` |
| Fallback bank static, no AI | Static only | ✓ Hardcoded bank, no generation | `round/route.ts:7-183` |
| DOM purity: ACTIVE_SOLVING → zero Engagement Layer | Enforced | ✓ MutationObserver removes forbidden selectors | `GameRoundWrapper.tsx:55-79`, `LearningWorkspace.tsx:117-144` |
| Mastery evidence written correctly | Written | **Not tested** — games don't call Mastery Engine | — |
| Viewport: 375px / 768px / 1280px + 200% zoom | Responsive | CSS uses tokens, grid/flex; **no automated viewport tests** | — |
| Accessibility: keyboard-only, non-color cues, drag-drop | WCAG 2.1 AA | **Partial** — buttons/inputs keyboard accessible, icons+text for status; **ConceptMatcher drag items not keyboard-focusable** | — |

### 6. QA Edge — Empty states, negative numbers, boundary grades, malformed AI
- **Empty problem/steps**: Zod `.min(1)` rejects ✓
- **Negative numbers**: SymPy handles; step text allows `-` ✓
- **Boundary grades**: K and 12 accepted; 13 rejected ✓
- **Malformed AI payloads**: Zod `safeParse` catches all ✓
- **ConceptMatcher 0 distractors**: Allowed (optional, max 4) ✓
- **StepBuilder 10 steps max**: Enforced ✓

### 7. Regression — S-1.1/1.2/1.4/1.5/1.6/2.1 behavior preserved
- **S-1.2 Verifier Service**: Called via client, subprocess mode works ✓
- **S-1.4 LearningWorkspace DOM purity**: Extended to GameRoundWrapper ✓
- **S-1.5 Mastery Engine**: Unchanged, games don't yet integrate — **no regression but no integration**
- **S-1.6 Theme tokens**: Games use `var(--color-*)`, `var(--bg-*)` ✓
- **S-2.1**: Not applicable (separate story)
- **All 323 tests pass** ✓

### 8. Runtime — Build, lint, typecheck, tests pass
- **Build**: ✓ Success
- **Typecheck**: ✓ Success
- **Tests**: ✓ 323/323 pass
- **Lint**: **4 errors in `validator.ts`** (unused var, prefer-const ×2, unused var) + 37 warnings elsewhere

### 9. Blast Radius — Changes confined to S-2.2 scope
- New files: `schemas.ts`, `validator.ts`, 3 game engines, `GameRoundWrapper`, 2 API routes, test files
- Modified: None (pure additions) ✓
- No changes to S-1.x code ✓

### 10. User Experience — Accessibility, responsive, keyboard, non-color cues, DOM purity
- **Semantic HTML**: `<main>`, `<section>`, `<button>`, `<label>` ✓
- **ARIA**: `aria-live="polite"` missing on verification feedback; `aria-label` on drag handles ✓
- **Focus**: Visible focus rings on buttons/inputs ✓
- **Non-color cues**: ✓/✗/◐ icons + text for status ✓
- **Touch targets**: Buttons ≥44px ✓
- **Zoom/reflow**: 200% zoom supported via flex/grid ✓
- **Drag-drop accessibility**: **ConceptMatcher items have `draggable` but no keyboard alternative (Enter/Space to pick, arrows to move, Enter to drop)** — fails WCAG 2.1.1
- **Viewport tests**: Manual only — **no Playwright/Cypress viewport tests**

---

## Critical Issues Requiring Fix

### 1. SymPy Verification Format Mismatch (BLOCKER)
**File:** `src/lib/content/validator.ts:145,157`
**Issue:** `expectedSteps.join(' -> ')` produces format that `OrderedStepsValidator._parse_steps` cannot parse (expects `;` or newlines).
**Fix:** Change join delimiter to `'; '` for both `student_answer` and `expected_answer`.
```typescript
// Current (broken)
student_answer: sbRound.payload.expectedSteps.join(' -> '),

// Fixed
student_answer: sbRound.payload.expectedSteps.join('; '),
```

### 2. Fallback Bank Not Loaded from JSON (BLOCKER)
**File:** `src/app/api/games/round/route.ts:5-183`
**Issue:** Hardcoded `PROBLEM_BANK` only covers 4 concepts; comment says "would be loaded from evals/golden-protege-transfer.json" but doesn't.
**Fix:** Load and parse JSON at module init; filter by conceptId, gradeLevel, difficulty, type.

### 3. Games Not Integrated into LearningWorkspace (BLOCKER for AC-2.2.2)
**Gap:** No page/route renders `StepBuilder`, `SpotTheBug`, `ConceptMatcher` inside the workspace. No wiring from game `onSubmit` → Mastery Engine `processEvidence`.
**Fix:** Create `/games/[conceptId]` page or extend LearningWorkspace with game mode; implement `onSubmit` to call `/api/mastery/record` with `evidenceType: 'activity_performance'`.

---

## High-Priority Issues

### 4. Lint Errors in validator.ts
- Line 25: Unused import `VerificationResult`
- Line 262: `currentRound` never reassigned → use `const`
- Line 264: `fallbackUsed` never reassigned → use `const` (also unused)
- Line 264: `fallbackUsed` assigned but never used

### 5. ConceptMatcher Drag-Drop Keyboard Accessibility
**File:** `src/components/games/ConceptMatcher.tsx:53-97`
**Issue:** Items have `draggable` and `onDragStart` but no keyboard handlers for pick/move/drop.
**Fix:** Add `onKeyDown` with Enter/Space to pick, Arrow keys to navigate, Enter to drop; `tabIndex={0}` on draggable items.

### 6. ConceptMatcher Right Column Not Focusable
**File:** `src/components/games/ConceptMatcher.tsx:235-282`
**Issue:** Right column items have `draggable` but no `tabIndex` or `role="button"`, not reachable via Tab.
**Fix:** Add `tabIndex={0}`, `role="button"`, `onKeyDown` matching left column.

### 7. Fallback Bank Returns Wrong Game Type
**File:** `src/lib/content/validator.ts:361-388`
**Issue:** `getFallbackProblem` always returns `type: 'step_builder'` regardless of requested type.
**Fix:** Accept `type` parameter; return matching type from bank.

### 8. Missing ARIA Live on Verification Feedback
**Files:** All 3 game engines (verification feedback divs)
**Issue:** Status changes announced only visually; screen readers won't notify.
**Fix:** Add `aria-live="polite"` to verification feedback containers.

---

## Medium-Priority Issues

### 9. No Automated Viewport/Accessibility Tests
**Gap:** Design requires 375px/768px/1280px + 200% zoom verification; keyboard-only gameplay test.
**Fix:** Add Playwright tests in `__tests__/e2e/` for each engine at required viewports.

### 10. Rate Limiting on Generation API
**File:** `src/app/api/games/generate/route.ts`
**Gap:** No rate limiting; DoS risk via repeated generation requests.
**Fix:** Add per-IP or per-childId rate limit (e.g., 10 req/min).

### 11. BuggyStepIndex Upper Bound Not Validated by Zod
**File:** `src/lib/content/schemas.ts:39`
**Issue:** `buggyStepIndex: z.number().int().min(0)` allows index ≥ `correctSteps.length`.
**Fix:** Add `.max(9)` (since max steps is 10) or refine with `.refine()`.

### 12. Transfer Distinctness Only Checks SpotTheBug
**File:** `src/lib/content/validator.ts:206-233`
**Issue:** `checkTransferDistinctness` only validates `spot_the_bug`; `step_builder` and `concept_matcher` transfer problems not checked for structural distinctness.
**Fix:** Extend to check step_builder expectedSteps vs problem bank; concept_matcher pairs vs bank.

---

## Evidence Summary

| Artifact | Location | Status |
|----------|----------|--------|
| Zod schemas | `src/lib/content/schemas.ts` | ✓ Complete |
| Validation pipeline | `src/lib/content/validator.ts` | ✓ Complete (format bug) |
| StepBuilder engine | `src/components/games/StepBuilder.tsx` | ✓ Complete |
| SpotTheBug engine | `src/components/games/SpotTheBug.tsx` | ✓ Complete |
| ConceptMatcher engine | `src/components/games/ConceptMatcher.tsx` | ✓ Complete (a11y gaps) |
| GameRoundWrapper | `src/components/games/GameRoundWrapper.tsx` | ✓ Complete |
| Problem bank (JSON) | `evals/golden-protege-transfer.json` | ✓ Complete (8 concepts × 3 types) |
| GET /api/games/round | `src/app/api/games/round/route.ts` | **Uses hardcoded bank** |
| POST /api/games/generate | `src/app/api/games/generate/route.ts` | ✓ Complete (template-based) |
| Pipeline tests | `src/lib/content/__tests__/validator.test.ts` | ✓ 53 tests pass |
| Engine tests | `src/components/games/__tests__/*.test.ts` | ✓ 4 engines × ~15 tests each |
| Build | `npm run build` | ✓ Pass |
| Typecheck | `npm run typecheck` | ✓ Pass |
| Lint | `npm run lint` | **4 errors** |
| All tests | `npm test` | ✓ 323/323 pass |

---

## Verdict

**FAILED** — Three blocking issues prevent AC-2.2.1 and AC-2.2.2 from being satisfied:

1. SymPy verification format mismatch causes all validations to fail in production
2. Fallback bank not loaded from JSON (only 4/8 concepts, wrong type fallback)
3. Games not integrated into LearningWorkspace; no mastery evidence flow

**Required for PASS:**
1. Fix `validator.ts` join delimiter to `'; '`
2. Load `evals/golden-protege-transfer.json` in `/api/games/round`
3. Create game integration page + wire `onSubmit` → `/api/mastery/record`
4. Fix 4 lint errors
5. Add keyboard drag-drop to ConceptMatcher

---

## Next Steps

1. **Resolver** to fix blocking issues (format mismatch, JSON loading, game integration)
2. **Builder** to address high-priority issues (lint, a11y, fallback type, ARIA)
3. **Checker** to re-verify after fixes
4. **Evaluator** to confirm ACs satisfied

---

**Checker Signature:** antigravity/gemini-4-hydrogen
**Handoff Location:** `atlas-run/handoffs/S-2.2/02-checker.md`
