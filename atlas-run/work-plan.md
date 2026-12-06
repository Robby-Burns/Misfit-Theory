# Work Plan — Misfit Theory

Derived by the Builder from `docs/atlas_project_specification_spec_001.md` (SPEC-001 v0.2) §20–§21 and `docs/product_experience_specification_pex_001_misfit_theory.md` (PEX-001 v3.0). This plan organizes the work; it adds no scope and changes no acceptance criterion. The advisory review in `docs/independent_implementation_plan_review_plan_review_001.md` was read and adjudicated in `atlas-run/handoffs/PLAN/03-builder-disposition.md`; no recommendation was accepted automatically. P1-DESIGN is mandatory before implementation. Status lives in `atlas-run/state.yaml`.

Story IDs `S-1.1` … `S-4.1` map directly to SPEC-001 §21 `Story 1.1` … `Story 4.1` (decision D-007).

Implementation discipline for later stories: strict TDD for all production behavior — write or update a failing test for each behavior and failure path first, then make the smallest coherent change that passes; never weaken, skip, or delete a valid test to obtain a pass. No implementation may begin until plan review, Builder disposition, and P1-DESIGN are complete.

Builder disposition overlays (from `atlas-run/handoffs/PLAN/03-builder-disposition.md`; decisions D-011–D-020):

- The `Scope (in / out)`, acceptance-criteria text, verification lines, and `Depends on` lines below remain the verbatim SPEC-001 §21 boundaries and dependencies.
- Supporting verification/bootstrap work is work-plan infrastructure only, required by SPEC-001 §16/§17/§22/§23/§25, not new product scope:
  - S-1.1 owns Node/TypeScript/Next.js bootstrap, import-boundary lint config, migration harness, minimal local App Router shell, shared structured logger/audit-log foundation, and local storage adapter boundary needed to verify AC-1.1.1–AC-1.1.3.
  - S-1.2 owns Python `[dev]` dependencies and pytest/ruff/mypy config; Python checks do not gate S-1.1.
  - Each story owns failing-test-first tests and failure-path evidence for its own ACs; no test may be weakened, skipped, or deleted.
  - Golden-set eval ownership: `evals/golden-ocr-worksheets.json` → S-1.3; `evals/golden-tutor-scenarios.json` → S-1.4; `evals/golden-protege-transfer.json` → S-2.2 with S-3.1. Phase gates use phase-scoped `evals:p1`/`evals:p2`/`evals:p3`; no gate invokes unbuilt later-phase sets.
  - P1-DESIGN inputs include PEX-001 v3.0 `XD-001`, `XD-002`, `XD-003`, `XD-007` and both brand boards in `docs/`; positive "Misfit" framing is required for younger learners.
  - Local-only verification: disposable local Postgres harness only; synthetic/mock OCR and AI fixtures; storage adapter `src/lib/storage/*` separates local signed-URL/TTL behavior from Vercel Blob; no live Neon, Blob, AI, voice, deployment, production access, or real child data.
  - S-4.1 acceptance criteria remain unchanged and are not complete in this run; see Q-002, Q-008, and Q-009.

## Phase

```text
Phase: P1 — Core Longitudinal Foundation (Stage 1 Active)
Source: SPEC-001 §20 "Phase 1"; stories in §21
Objective: Ship complete Day-1 database schema, family/child isolation, 6-layer CSS personalization (Explorer → Studio), element-level OCR confidence gate, typed Python SymPy verifier, deterministic Socratic Tutor State Machine, Central Mastery Engine, and supportive Parent Dashboard.
Risk: HIGH
Stories: S-1.1, S-1.2, S-1.3, S-1.4, S-1.5, S-1.6
Exit conditions (from docs/, each testable):
  EC-P1-1: All Story 1.1–1.6 acceptance criteria pass.
  EC-P1-2: Zero cross-child data leakage.
  EC-P1-3: Zero `eval()` usage.
  EC-P1-4: OCR gate blocks low-confidence symbols.
  EC-P1-5: Tutor non-leakage verified.
Checks required at the gate (names from tooling.yaml): test, lint, format_check, type_check, build, security, secret_scan, dependency_check, frontend_test, frontend_build, e2e, runtime_smoke, db_fresh_setup (disposable local harness only), evals:p1. Phase-scoped evals use only built sets; the real full 4-preset `AC-1.4.3` DOM matrix, all P1 §15 log fields/events, and the §15 privacy exclusions are checked here before P1 exit.
Runtime / database relevance: Next.js local runtime and Python SymPy verifier only; Neon schema/repository artifacts are required by SPEC-001 §16 but live Neon, Vercel deployment, production access, and real child data are forbidden in this run. UI checks use synthetic/sample data.
```

```text
Phase: P2 — Adaptive Spaced Repetition, Core Games, & Bounded Economy (Stage 2 Active)
Source: SPEC-001 §20 "Phase 2"; stories in §21
Objective: Activate adaptive spaced-repetition scheduling, first 3 modular React game engines (Step-by-Step Builder, Spot the Bug, Concept Matcher), and bounded Points/Coins economy + Trophy Room.
Risk: MEDIUM
Stories: S-2.1, S-2.2, S-2.3
Exit conditions (from docs/, each testable):
  EC-P2-1: Generated game problems pass deterministic answer verification.
  EC-P2-2: Idempotent Coin awards prevent duplicate credits or mistake farming.
  EC-P2-3: `TRANSFER_CHECK` gate enforced for `mastered` state.
Checks required at the gate (names from tooling.yaml): test, lint, format_check, type_check, build, security, secret_scan, dependency_check, frontend_test, frontend_build, e2e, runtime_smoke, evals:p2; db_fresh_setup if a disposable local harness exists.
Runtime / database relevance: Local app runtime with synthetic concept/mastery/economy data; no live Neon, Blob, AI provider, or production deployment. Golden-set evals use recorded/synthetic fixtures.
```

```text
Phase: P3 — Full Ecosystem: Protégé Mode, Remaining Games, Multi-Subject Campaigns, & Voice (Stage 3 Active)
Source: SPEC-001 §20 "Phase 3"; stories in §21
Objective: Activate AI Protégé Mode ("Teach the AI"), remaining 3 game engines (Boss Battle, Cloze, Speed Blitz), custom multi-subject story campaigns + passive Family Co-Op, and optional STT/TTS voice interaction.
Risk: MEDIUM
Stories: S-3.1, S-3.2, S-3.3
Exit conditions (from docs/, each testable):
  EC-P3-1: Campaign engine obeys `Mastery Engine` → `Instructional Engine` → `Campaign Engine` authority hierarchy.
  EC-P3-2: Family Co-Op exposes zero sibling rankings.
  EC-P3-3: WCAG AA & keyboard/touch/voice accessibility verified.
Checks required at the gate (names from tooling.yaml): test, lint, format_check, type_check, build, security, secret_scan, dependency_check, frontend_test, frontend_build, e2e, runtime_smoke, evals:p3; db_fresh_setup if a disposable local harness exists.
Runtime / database relevance: Local app runtime with synthetic campaign/voice fixtures; no live services, real child data, or production access. Voice/AI failures must be exercised with mocks/fault injection.
```

```text
Phase: P4 — Outcome Evaluation
Source: SPEC-001 §20 "Phase 4"; story in §21
Objective: Evaluate live family production outcomes against `PEX-001` outcome bars (§2.3, §3) and record the `PEX-001` §8.4 post-implementation decision.
Risk: LOW
Stories: S-4.1
Exit conditions (from docs/, each testable):
  EC-P4-1: Evidence recorded in `PEX-001` §8.2 for all §15 Outcome Evidence rows.
  EC-P4-2: `PEX-001` §8.4 decision (`PERSEVERE` / `PIVOT` / `STOP` / `CONTINUE TESTING`) logged.
  EC-P4-3: Any invalidated hypothesis opens a §30 Trigger B amendment review.
Checks required at the gate (names from tooling.yaml): none can satisfy production evidence in this run; see run limitation below and Q-002. Do not invent evidence or weaken the exit conditions.
Runtime / database relevance: Requires production telemetry and TARGET_USER/PRODUCTION evidence per SPEC-001 §15 and PEX-001 §8.1–§8.4. User forbids deployment, production access, and real services/data in this run, so this phase's evidence-dependent exit conditions cannot be met here; the limitation is recorded for later workflow handling.
```

## Story

```text
Story: S-1.1 — Full Longitudinal Neon Schema, Family Auth, & Child Data Isolation
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.1"
Risk: HIGH
Objective: Establish the complete Day-1 Neon Postgres schema, repository layer, and server-side family/child session isolation.
Traces to: `FR-001`, `INV-007`, `INV-008`, `PH-001`, `HX-001`
Depends on: None
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/db/schema.sql`, `src/lib/db/repositories/*`, `src/lib/auth/*`, `src/lib/ai/adapter.ts`
  Out: Anything not listed; SPEC-001 §4.2 out-of-scope items and §4.3 NG-01–NG-07; no sibling comparison metrics or other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §12, §13, §15, §17
Disposition planning notes (do not alter AC text):
  Supporting bootstrap/test ownership: Node/TypeScript/Next.js manifests and configs, local App Router shell, DB migration harness, import-boundary lint, secret scan, and failing-test-first tests for AC-1.1.1–AC-1.1.3 (D-011). Python verifier checks are staged in S-1.2, not here.
  Day-1 relational foundation for AC-1.1.1: include `families`, `child_profiles`, `sessions`, `concepts`, `concept_prerequisites`, `homework_sessions`, `homework_items`, `spaced_repetition_schedule`, `audit_logs`, `telemetry_events`, and `family_coop_expeditions` alongside the ten named tables, plus §23 indexes on `(family_id, child_id, concept_id)` and `next_review_at`; dormant Phase 2/3 columns must be nullable or safely defaulted (D-013, D-018).
  Deterministic seed: canonical K–12 concept/prerequisite seed and alias lookup for PEX-001 §9.3; concept resolution is consumed by S-1.5, with no embedding/fuzzy AI service added (D-013).
  Shared foundations: §15 structured JSON logger fields and required product telemetry events, with `child_id` hashed/scoped as specified and no raw PII, tokens, raw worksheet images, or learning content in logs; §13 immutable audit logs, one-click parent export/delete repository support, grade-promotion archive-with-retention support, and `src/lib/storage/*` adapter boundary for signed-URL/TTL tests (D-014, D-015).
  Isolation/elevation: `child_id`-namespaced client recovery keys, server-side `child_id` replay validation (`403` on mismatch), and distinct server-issued `Parent_Admin` elevation for `/parent` and `/api/parent/*` (D-016).
  Local harness: disposable local PostgreSQL/pglite-style harness must be executable before migration evidence is claimed; if unavailable, AC-1.1.1 is `UNVERIFIED`, never skipped (Q-007).
Acceptance criteria:
  AC-1.1.1: Complete Neon schema deploys cleanly with separated tables for `assignments`, `activity_performances`, `concept_mastery`, `mastery_evidence`, `misconception_logs`, `ocr_extractions`, `tutor_sessions`, `economy_ledger` (with `idempotency_key`), `trophy_artifacts`, and `campaigns`.
    Verification: Migration execution test + schema inspection.
  AC-1.1.2: Every child-scoped query/mutation enforces `family_id` and `child_id` from server session; switching profiles rotates session tokens; cross-child ID manipulation returns `403`.
    Verification: Automated security integration test attempting cross-sibling read/write/enumeration.
  AC-1.1.3: Portability constraints (§17) hold: zero direct LLM SDK or raw SQL imports outside `src/lib/ai/*` and `src/lib/db/*`; zero hardcoded secrets.
    Verification: Automated lint/import check + secret scan.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Unauthenticated requests or requests with mismatched `child_id` must be rejected with `401`/`403` without leaking record existence.
  Failure Behavior: DB connection errors return structured `503` without partial commits (§10).
UX Design: NOT_REQUIRED (Backend schema, auth middleware, and portability architecture)
Design file: not required
```

```text
Story: S-1.2 — Python `SymPy` Typed Math & Problem Verification Engine
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.2"
Risk: HIGH
Objective: Implement the deterministic typed verification service in Python (`SymPy`) and TypeScript bridge without `eval()`.
Traces to: `FR-004`, `INV-001`, `INV-002`, `PH-001`
Depends on: Story 1.1
Scope (in / out):
  In (verbatim SPEC-001 §21): `services/verifier/main.py`, `services/verifier/validators/*`, `src/lib/verification/client.ts`
  Out: Anything not listed; no LLM-only grading, no `eval()`/`exec()`-based parsing, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §11, §14, §16
Disposition planning notes (do not alter AC text):
  S-1.2 owns Python `[dev]` dependencies, pytest/ruff/mypy configuration, and verifier tests; no Python command gates S-1.1 (D-011).
  Harden restricted AST parsing with length caps, AST depth/exponent bounds, bounded CPU/memory, and a hard per-request timeout/worker cap consistent with the §10 `>3s` timeout and §14 `<500ms` p95 target; use an env-configured internal verifier token (planning header `X-Verifier-Token`) so the service is not an unauthenticated compute endpoint (D-016).
  Standardize the unsupported-type status as `unverified_manual_review` per AC-1.2.2/§7/§11; UI display copy may explain rubric/parent review without changing SPEC-001 §8 wording (D-019).
  Benchmark local warm `SymPy` latency against `<500ms` p95; live Vercel cold-start/topology validation is deferred under the no-deployment constraint (Q-008).
Acceptance criteria:
  AC-1.2.1: Verifier accurately grades numeric/rational equality (`3/4` == `0.75`), symbolic expression equivalence (`2(x+3)` == `2x+6`), multi-root equation solution sets (`x^2=9` → `{-3, 3}`), inequalities (`x > 3`), polynomial factoring (`(x-3)(x+3)`), unit conversions (`3 ft` == `36 in`), multiple-choice, and ordered steps.
    Verification: Comprehensive Python `pytest` suite across all 8 verification types.
  AC-1.2.2: Malicious strings (e.g., `__import__('os')`) are rejected safely via restricted AST parsing; `eval()` and `exec()` are absent from codebase; unsupported problem types return `unverified_manual_review`.
    Verification: Security fuzz test + static AST/grep check.
  AC-1.2.3: Verification latency meets `< 500ms` p95 target (§14); service outage returns `VERIFICATION_UNAVAILABLE` without falling back to LLM grading.
    Verification: Latency benchmark + fault-injection test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Ambiguous or malformed math expressions return structured syntax feedback rather than crashing or marking incorrect.
  Failure Behavior: Timeout (`>3s`) triggers single retry then `VERIFICATION_UNAVAILABLE` (§10).
UX Design: NOT_REQUIRED (Internal deterministic verification microservice & client)
Design file: not required
```

```text
Story: S-1.3 — Element-Level Confidence-Gated Homework Ingestion Pipeline
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.3"
Risk: HIGH
Objective: Build async worksheet upload to private Vercel Blob, structured OCR extraction with per-element confidence, and granular child confirmation UI.
Traces to: `FR-003`, `INV-003`, `HX-002`
Depends on: Story 1.1, Story 1.2
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/app/api/homework/*`, `src/lib/ocr/*`, `src/components/homework/OcrConfirmationGate.tsx`
  Out: Anything not listed; no tutoring from unconfirmed medium/low OCR (NG-02/INV-003), no real child worksheets, no live Blob/AI provider, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §11, §12, §13, §15, §16
Disposition planning notes (do not alter AC text):
  Async lifecycle: include `GET /api/homework/[id]/status` style polling, durable `OCR_PENDING` → `OCR_NEEDS_CONFIRMATION` | `OCR_READY` | `OCR_FAILED` transitions, and stale-job recovery to `OCR_MANUAL_FALLBACK` preserving the raw image reference (D-017).
  Upload validation: server-side magic-byte JPEG/PNG/WebP MIME checks, 10MB cap, and synthetic fixtures only; no real child worksheets (MISSING-003).
  Storage adapter: use `src/lib/storage/*` with an env-selected local signed-URL/TTL implementation for tests and a Vercel Blob adapter for the documented production stack; enforce the import boundary with the AI/DB lint rules (D-015).
  Evidence ownership: `evals/golden-ocr-worksheets.json` lives with S-1.3; emit/assert §15 `homework_uploaded`, `ocr_gate_confirmed`, and `ocr_job_duration_ms` with synthetic/mock fixtures (D-014, D-017).
Acceptance criteria:
  AC-1.3.1: Raw image reference, immutable raw OCR JSON, per-element confidence (`problem_number`, `printed_equation`, `handwritten_work`, `critical_symbols`, `diagram_labels`), and child corrections are stored as distinct fields in Neon.
    Verification: Integration test verifying raw OCR immutability after user edit.
  AC-1.3.2: Problems with `medium`/`low` confidence critical elements or OCR-`SymPy` parser conflicts are blocked from tutoring/games until confirmed by the child, while `high`-confidence problems on the same page remain immediately accessible.
    Verification: Integration test with mixed-confidence multi-problem worksheet payload.
  AC-1.3.3: Raw worksheet images in Vercel Blob are accessible only via signed URLs and purged automatically past retention TTL.
    Verification: Unauthorized URL access check (`403`) + TTL cleanup job test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Non-image files or files `>10MB` are rejected at upload; OCR failure triggers `OCR_MANUAL_FALLBACK`.
  Failure Behavior: Failed OCR preserves image and offers immediate manual problem entry (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: UI layout for cropped problem snippet confirmation and inline equation editing.
Design file: atlas-run/design/S-1.3.md
```

```text
Story: S-1.4 — Deterministic Tutor State Machine & Clean Learning Workspace
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.4"
Risk: HIGH
Objective: Implement the server-controlled Socratic Tutor State Machine, answer-leak guard, parallel worked examples, and distraction-free Learning Workspace UI.
Traces to: `FR-005`, `INV-001`, `INV-004`, `INV-006`, `HX-003`, `XD-002`, `XD-003`
Depends on: Story 1.1, Story 1.2, Story 1.3
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/tutor/state-machine.ts`, `src/app/api/tutor/*`, `src/components/workspace/LearningWorkspace.tsx`
  Out: Anything not listed; no answer-dumping, no campaign clutter/timers during active solving (NG-06/INV-006), no direct LLM state mutation, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §11, §12, §14, §15, §22
Disposition planning notes (do not alter AC text):
  AC-1.4.3 verification is staged without changing its text: S-1.4 proves workspace purity on the base workspace with test-only preset fixtures and does not implement production preset tokens; S-1.6 and P1-GATE verify the real four-preset DOM matrix before Phase 1 exit (D-012).
  Define a typed `TransferCheckValidator` contract in S-1.4 for S-1.5 to implement, avoiding state-machine rework; SPEC-001 dependency direction is not reversed (D-012).
  Harden `INV-004` with structured guiding-question-only outputs in protected states plus deterministic canonical, decimal/fraction/LaTeX, symbolic-equivalence, and number-word leak checks; use distinct worked-example numbers (D-016).
  Enforce the §6 2,000-char turn cap and adversarial prompt-injection cases; namespace client caches/recovery queues by `child_id`, clear on profile switch, and reject replayed mutations whose `child_id` mismatches the active session (`403`) (D-016).
  Emit/assert §15 `problem_attempted`, `hint_escalated`, `parallel_example_shown`, and `tutor_ttft_ms` locally with mocks; own `evals/golden-tutor-scenarios.json`, including equivalent-form leak cases; provide minimal deterministic fallback item references from the seeded concepts for `AI_DEGRADED_FALLBACK` without adding a new game (D-014, D-016, D-017).
Acceptance criteria:
  AC-1.4.1: State transitions (`INDEPENDENT_ATTEMPT` → `HINT_1_DIRECTION` → `HINT_2_NARROW` → `HINT_3_TARGETED` → `PARALLEL_WORKED_EXAMPLE` → `RETURN_TO_ORIGINAL` → `TRANSFER_CHECK`) are enforced server-side; LLM cannot mutate state directly; early understanding jumps directly to `TRANSFER_CHECK`.
    Verification: State-machine unit tests + adversarial prompt tests.
  AC-1.4.2: Output guard blocks any response containing the canonical answer to the assigned problem during protected states; `PARALLEL_WORKED_EXAMPLE` uses distinct numbers and requires returning to the original problem.
    Verification: Automated answer-leak test suite + eval check (§22).
  AC-1.4.3: During `ACTIVE_SOLVING`, Learning Workspace DOM renders zero campaign narratives, decorative animations, or unrequested timers.
    Verification: E2E DOM assertion test across all presets.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Malformed LLM JSON or state violation triggers regeneration (max 2) then deterministic fallback prompt.
  Failure Behavior: Session refresh/interruption restores exact `tutor_session` state from Neon (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Clean problem-solving workspace separating Engagement Layer from active problem solving.
Design file: atlas-run/design/S-1.4.md
```

```text
Story: S-1.5 — Central Learning & Mastery Engine (Separated Records & Misconceptions)
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.5"
Risk: HIGH
Objective: Implement deterministic mastery state transitions, structured misconception tracking, instructional representation logging, and transfer-check validation.
Traces to: `FR-006`, `INV-001`, `INV-005`, `PH-001`, `HX-003`
Depends on: Story 1.1, Story 1.2, Story 1.4
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/mastery/engine.ts`, `src/lib/mastery/misconceptions.ts`, `src/lib/mastery/transfer-validator.ts`
  Out: Anything not listed; no VARK labels, no AI narrative writing directly to mastery status, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §12, §15
Disposition planning notes (do not alter AC text):
  Resolve extracted topic labels to canonical `concept_id` records from the S-1.1 seed/alias lookup so equivalent labels do not fragment longitudinal mastery; no new AI service is introduced (D-013).
  Implement the S-1.4 `TransferCheckValidator` contract here; emit/assert `transfer_check_passed`, `mastery_state_changed`, and idempotent replay evidence without duplicate increments (D-012, D-014).
Acceptance criteria:
  AC-1.5.1: Assignment completion, activity performance, and concept mastery update independently; completing a worksheet with hints sets mastery to `developing`, never `mastered`.
    Verification: Unit & integration tests verifying separated state updates.
  AC-1.5.2: Transitioning to `mastered` requires independent accuracy, zero active misconceptions, and passing a structurally distinct `TRANSFER_CHECK` problem.
    Verification: Mastery transition audit test suite.
  AC-1.5.3: Recurring errors create/increment structured `misconception_logs` and downgrade mastery confidence; helpful representations are logged per concept without VARK labels.
    Verification: Misconception recurrence integration test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: AI narrative output cannot write directly to `concept_mastery.status`.
  Failure Behavior: Idempotent evidence writes prevent duplicate mastery increments on retry (§10).
UX Design: NOT_REQUIRED (Core domain engine)
Design file: not required
```

```text
Story: S-1.6 — Six-Layer UI Personalization System & Supportive Parent Dashboard
Phase: P1
Source: docs/atlas_project_specification_spec_001.md §21 "Story 1.6"
Risk: MEDIUM
Objective: Deliver the 4 developmental UI presets (Explorer, Adventurer, Challenger, Studio) with 6-layer customization and the supportive `/parent` dashboard.
Traces to: `FR-001`, `FR-002`, `FR-009`, `INV-007`, `HX-001`, `XD-001`
Depends on: Story 1.1, Story 1.5
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/styles/themes/*`, `src/components/personalization/*`, `src/app/parent/*`
  Out: Anything not listed; no sibling rankings/surveillance metrics, no real child data, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §13, §15, §23
Disposition planning notes (do not alter AC text):
  Apply PEX-001 v3.0 `XD-007` positive "Misfit" framing in onboarding/theme/dashboard copy for younger learners, using both `docs/` brand boards as visual inputs via P1-DESIGN; no negative or "out of place" framing (D-014, MISSING-001).
  Parent UI scope includes child-profile management, grade promotion that archives prior assignment clutter while retaining all mastery/Points/Coins/trophies, parent-configured image retention (30-day default per Q-004), and one-click export/deletion with audit entries; only synthetic test data is used in this run (D-014).
  Enforce distinct server-issued `Parent_Admin` elevation for `/parent` and `/api/parent/*` rather than a client toggle; assert `403` for child profiles (D-016).
  Run the full four-preset DOM/contrast matrix for staged AC-1.4.3 verification and emit/assert `preset_customized` telemetry (D-012, D-014).
Acceptance criteria:
  AC-1.6.1: Children can switch between *Explorer*, *Adventurer*, *Challenger*, and *Studio* presets and customize colors, dark/light mode, layout density, font size/spacing, and reduced motion while preserving 100% of mastery, Points, Coins, and enforcing WCAG AA contrast.
    Verification: E2E preset-switching test + automated contrast/accessibility audit.
  AC-1.6.2: `/parent` dashboard renders concept heatmaps, helpful instructional representation notes per topic, and daily "Dinner Table" conversation starters—with zero sibling ranking tables or surveillance timers.
    Verification: Component & API payload inspection test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Child accounts cannot access `/parent` routes (`403`).
  Failure Behavior: Corrupted preference JSON reverts cleanly to default grade preset (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Theme customizer UI and supportive Parent Dashboard layout.
Design file: atlas-run/design/S-1.6.md
```

```text
Story: S-2.1 — Adaptive Spaced Repetition Scheduler & Mastery Mode Entry
Phase: P2
Source: docs/atlas_project_specification_spec_001.md §21 "Story 2.1"
Risk: MEDIUM
Objective: Implement dynamic review interval scheduling (`next_review_at`) and the *Mastery Mode* entry flow.
Traces to: `FR-006`, `FR-007`, `HX-003`
Depends on: Story 1.5
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/mastery/spaced-repetition.ts`, `src/app/mastery/*`
  Out: Anything not listed; no penalizing of slow response times, no unseen-concept review queue, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §15
Disposition planning notes (do not alter AC text):
  Add *Quick Practice* entry selection alongside *Mastery Mode* as the PEX-001 §5/§6.3 `XD-004` entry-mode support, with `mode_selected` telemetry; P1 retains only the minimal deterministic fallback item references already assigned to S-1.4 (D-014).
  Planning verification sequencing uses S-1.4 clean-workspace semantics and S-1.5 canonical concepts; SPEC-001 `Depends on: Story 1.5` remains unchanged (D-012).
Acceptance criteria:
  AC-2.1.1: Review intervals adjust dynamically based on retrieval accuracy and hint reliance without penalizing slow response times; failed delayed retrieval transitions `mastered` → `needs_review`.
    Verification: Scheduler simulation unit tests.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Unseen concepts are excluded from spaced-repetition review queues.
  Failure Behavior: Scheduler calculation error defaults safely to 1-day review interval.
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Mastery Mode due-concept queue UI.
Design file: atlas-run/design/S-2.1.md
```

```text
Story: S-2.2 — Content Validation Pipeline & First 3 Modular React Game Engines
Phase: P2
Source: docs/atlas_project_specification_spec_001.md §21 "Story 2.2"
Risk: MEDIUM
Objective: Build the multi-stage AI content validation pipeline and the first 3 reusable React game engines (*Step-by-Step Builder*, *Spot the Bug*, *Concept Matcher*).
Traces to: `FR-007`, `INV-002`, `INV-006`, `XD-002`
Depends on: Story 1.2, Story 1.5
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/content/validator.ts`, `src/components/games/StepBuilder.tsx`, `SpotTheBug.tsx`, `ConceptMatcher.tsx`
  Out: Anything not listed; no unverified generated questions reaching a child, no distracting clutter during solving, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §11, §22
Disposition planning notes (do not alter AC text):
  Planning verification sequencing adds S-1.4 (clean Learning Workspace) and S-1.5 (mastery evidence) as prerequisite behaviors; SPEC-001 `Depends on: Story 1.2, Story 1.5` remains unchanged (D-012).
  Own the validated static concept problem bank used by the §10 generation-failure fallback; share `evals/golden-protege-transfer.json` ownership with S-3.1 and use `evals:p2` at the Phase 2 gate (D-011, D-014).
Acceptance criteria:
  AC-2.2.1: Every AI-generated game round passes Zod schema validation, curriculum/grade check, and deterministic answer verification before reaching the child; transfer problems vary structure/context beyond trivial digit swaps.
    Verification: Content pipeline integration test with intentionally invalid AI payloads.
  AC-2.2.2: All 3 game engines render cleanly inside the Learning Workspace without distracting clutter and write structured evidence to the Mastery Engine.
    Verification: E2E gameplay & mastery evidence verification test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Unverified generated questions are discarded and regenerated (max 2) before fallback.
  Failure Behavior: Generation failure falls back to validated concept problem bank (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Clean, distraction-free interactive game templates.
Design file: atlas-run/design/S-2.2.md
```

```text
Story: S-2.3 — Idempotent Points/Coins Economy & Multi-Year Trophy Room
Phase: P2
Source: docs/atlas_project_specification_spec_001.md §21 "Story 2.3"
Risk: MEDIUM
Objective: Activate permanent Points, bounded spendable Coins, theme/audio shop unlocks, non-punitive streak protection, and the permanent Trophy Room.
Traces to: `FR-009`, `INV-008`, `HX-006`, `XD-006`
Depends on: Story 1.1, Story 1.5
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/economy/ledger.ts`, `src/components/economy/TrophyRoom.tsx`, `Shop.tsx`
  Out: Anything not listed; no negative balances, no real-world coupon items (NG-05), no mistake farming, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §13, §15
Disposition planning notes (do not alter AC text):
  Enforce cap checks and debit/credit mutations inside a DB transaction with row-level locking or equivalent serialization, `CHECK (coins_balance >= 0)`, and `UNIQUE (family_id, child_id, idempotency_key)` on `economy_ledger`; assert rollback and concurrent earn/spend behavior locally (D-018).
  Emit/assert `coins_awarded` telemetry and immutable economy audit entries using synthetic data only (D-014).
Acceptance criteria:
  AC-2.3.1: Coin awards enforce `idempotency_key` uniqueness, daily/session earn caps, and zero rewards for repeated failures or below-grade tasks; missing a day pauses rather than erases cumulative streaks/Points.
    Verification: Concurrency/retry idempotency tests + mistake-farming boundary tests.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Negative balances or real-world coupon items are rejected at schema and API layers.
  Failure Behavior: DB transaction failure rolls back balance changes atomically (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Trophy Room shelf and customization unlock shop.
Design file: atlas-run/design/S-2.3.md
```

```text
Story: S-3.1 — AI Protégé Mode ("Teach the AI") & Remaining 3 Game Engines
Phase: P3
Source: docs/atlas_project_specification_spec_001.md §21 "Story 3.1"
Risk: MEDIUM
Objective: Activate AI Protégé peer-teaching mode and the remaining 3 game engines (*Boss Battle*, *Fill-in-the-Blank Cloze*, *Speed Blitz* gated behind comprehension).
Traces to: `FR-007`, `INV-006`, `HX-004`
Depends on: Story 2.2
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/tutor/protege.ts`, `src/components/games/BossBattle.tsx`, `ClozeGame.tsx`, `SpeedBlitz.tsx`
  Out: Anything not listed; no false scientific/historical claims, no premature Speed Blitz access, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §11, §15, §22
Disposition planning notes (do not alter AC text):
  Enforce the §6 2,000-char Protégé turn cap and mock-only groundedness cases; co-own `evals/golden-protege-transfer.json` with S-2.2 and use `evals:p3` at the Phase 3 gate (D-011, MISSING-003).
  Emit/assert `protege_session_completed` telemetry with synthetic fixtures only (D-014).
Acceptance criteria:
  AC-3.1.1: AI Protégé asks curriculum-grounded clarifying questions without introducing false scientific/historical claims; *Speed Blitz* remains locked until `concept_mastery.status` reaches at least `developing` with verified step comprehension.
    Verification: Protégé eval suite (§22) + comprehension-gate integration test.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Uncomprehended topics cannot launch *Speed Blitz*.
  Failure Behavior: Protégé AI timeout preserves child's explanation draft for recovery (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Protégé dialogue interface and remaining 3 game templates.
Design file: atlas-run/design/S-3.1.md
```

```text
Story: S-3.2 — Custom Multi-Subject Story Campaigns & Passive Family Co-Op
Phase: P3
Source: docs/atlas_project_specification_spec_001.md §21 "Story 3.2"
Risk: MEDIUM
Objective: Activate child-seeded multi-subject 5–7 day Story Campaigns and optional passive Family Co-Op expedition maps.
Traces to: `FR-008`, `INV-006`, `INV-007`, `HX-005`, `XD-004`, `XD-005`
Depends on: Story 1.5, Story 2.2
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/campaigns/story-bible.ts`, `src/components/campaigns/CampaignMap.tsx`, `FamilyCoOpMap.tsx`
  Out: Anything not listed; no sibling rankings/pings/public individual contribution metrics (NG-03/XD-005), no narrative overriding prerequisites, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §11, §13, §15
Disposition planning notes (do not alter AC text):
  Planning verification sequencing explicitly consumes S-1.3 active homework confidence state and S-2.1 due spaced-repetition concepts before campaign checkpoints; SPEC-001 `Depends on: Story 1.5, Story 2.2` remains unchanged (D-012).
  Assert age-appropriate theme sanitization, no sibling metrics/pings, and clean fallback to *Quick Practice* using the S-2.1 entry mode and validated bank; no narrative may override prerequisites (D-014).
Acceptance criteria:
  AC-3.2.1: Custom themes are sanitized for age appropriateness; active homework and due concepts selected by the Mastery Engine govern chapter checkpoints; narrative beats render strictly before/after the clean Learning Workspace.
    Verification: Authority-hierarchy integration test + workspace purity check.
  AC-3.2.2: Family Co-Op displays shared expedition progress while keeping individual scores, concepts, and errors completely private; zero sibling pings exist.
    Verification: API payload inspection & E2E privacy test across sibling accounts.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Story generator cannot override prerequisite or grade-calibration rules.
  Failure Behavior: Story generation outage falls back seamlessly to *Quick Practice* (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Engagement-layer story chapter screens and shared family expedition map.
Design file: atlas-run/design/S-3.2.md
```

```text
Story: S-3.3 — Multi-Modal Voice STT/TTS & Full Accessibility Verification
Phase: P3
Source: docs/atlas_project_specification_spec_001.md §21 "Story 3.3"
Risk: LOW
Objective: Enable optional speech-to-text and text-to-speech across all presets and verify full keyboard/touch/voice accessibility.
Traces to: `FR-002`, `HX-001`
Depends on: Story 1.6, Story 3.1
Scope (in / out):
  In (verbatim SPEC-001 §21): `src/lib/voice/*`, `src/components/accessibility/*`
  Out: Anything not listed; no mandatory single input mode, no real child data, no live voice provider, and no other stories' implementation scope.
Cross-Cutting Requirements Touched: §10, §23
Disposition planning notes (do not alter AC text):
  For the §3.3 E2E "every core workflow" claim, verification sequencing must cover homework confirmation (S-1.3), tutoring (S-1.4), due-concept entry (S-2.1), game engines (S-2.2), campaigns (S-3.2), and settings (S-1.6); SPEC-001 `Depends on: Story 1.6, Story 3.1` remains unchanged and later stories are prerequisites only for test coverage (D-012).
  Use mocked STT/TTS and fault injection only; no live voice provider or real child data (D-015).
Acceptance criteria:
  AC-3.3.1: Every core workflow (navigation, homework confirmation, problem solving, tutoring, Protégé, settings) is operable via keyboard, touch, or voice without locking any child into a single input mode.
    Verification: Automated WCAG 2.1 AA audit + manual multi-modal E2E walkthrough.
Failure paths that must be handled:
  Rejection / Boundary Conditions: Voice API unavailability disables mic button cleanly without blocking typing/touch.
  Failure Behavior: STT/TTS error degrades gracefully to text/touch input (§10).
UX Design: REQUIRED
Design Handoff / Not-Required Rationale: Voice control bar and accessibility preferences panel.
Design file: atlas-run/design/S-3.3.md
```

```text
Story: S-4.1 — Outcome Evaluation (`PEX-001` Post-Implementation Review)
Phase: P4
Source: docs/atlas_project_specification_spec_001.md §21 "Story 4.1"
Risk: LOW
Objective: Collect production telemetry and family qualitative feedback at Weeks 2, 4, 6, and 8 to evaluate `PH-001` and `HX-001`–`HX-006` against `PEX-001` outcome bars.
Traces to: `PH-001`, `HX-001`–`HX-006`
Depends on: Story 1.6, Story 2.3, Story 3.3
Scope (in / out):
  In (verbatim SPEC-001 §21): `product-experience-specification.md` (§8.2, §8.4), `/parent` telemetry export
  Out: Anything not listed; no marking hypotheses `VALIDATED` without TARGET_USER/PRODUCTION evidence, no fabricated telemetry, and no spec edits.
Cross-Cutting Requirements Touched: §15
Acceptance criteria:
  AC-4.1.1: All §15 Outcome Evidence signals are recorded in `PEX-001` §8.2 and evaluated against `PEX-001` §2.3 bars (`PH-001`).
    Verification: Completed `PEX-001` §8.2 evidence log.
  AC-4.1.2: Stage 1 hypotheses (`HX-001`, `HX-002`) evaluated at Week 2 with documented evidence states.
    Verification: `PEX-001` §3 register updated.
  AC-4.1.3: Stage 2 hypothesis (`HX-003`) evaluated at Week 4 with misconception-to-transfer conversion metrics.
    Verification: `PEX-001` §3 register updated.
  AC-4.1.4: Stage 3 hypotheses (`HX-004`, `HX-005`, `HX-006`) evaluated at Weeks 6–8 and `PEX-001` §8.4 gate decision (`PERSEVERE`/`PIVOT`/`STOP`/`CONTINUE TESTING`) recorded.
    Verification: Completed `PEX-001` §8.4 record (and §30 amendment opened if any hypothesis invalidated).
Failure paths that must be handled:
  Rejection / Boundary Conditions: Hypotheses cannot be marked `VALIDATED` without `TARGET_USER` / `PRODUCTION` evidence.
  Failure Behavior: Missing telemetry blocks sign-off until instrumentation gap is fixed.
UX Design: NOT_REQUIRED (Evaluation & governance review)
Design file: not required
Run limitation (recorded, not a spec change): The user forbids deployment, production access, and real services/data. Live family telemetry and qualitative feedback therefore cannot be collected in this run; AC-4.1.1–AC-4.1.4 remain unchanged and must not be claimed complete without genuine evidence. See Q-002 for later workflow handling.
Disposition planning note (do not alter AC text): SPEC-001 §21 lists editing `product-experience-specification.md` (§8.2, §8.4) in S-4.1 scope, but `atlas/kernel.md` safety rails prohibit roles from editing `docs/`. No role may edit `docs/` here; any product-document update requires a human-approved amendment/record handled outside Builder execution. Reaching P4 with blocked production evidence is handled through the applicable workflow stop/human resolution, not by inventing evidence or weakening criteria (D-020, Q-002, Q-009).
```
