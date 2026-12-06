# Atlas Guides — Independent Implementation Plan Review

> ## IMPORTANT — ADVISORY REVIEW ONLY
>
> This document defines an **independent advisory review** of an implementation plan.
>
> The reviewer does **not** necessarily have access to the complete repository, complete project history, all architectural decisions, undocumented constraints, hidden dependencies, or the full implementation context.
>
> Therefore:
>
> **Review findings are not authoritative instructions.**
>
> A finding must not be treated as fact merely because it appears in this review.
>
> The Builder must independently evaluate every finding against the actual repository, the approved specification, existing architecture, project standards, and available project context before changing the implementation plan.
>
> The reviewer does not approve, reject, or authorize implementation.
>
> **The approved specification remains authoritative. The Builder owns the final implementation plan.**

---

# Context Limitations

Before reviewing, identify what context you actually have.

## Context Available

List the material supplied to you:

- [x] Approved story/specification (`SPEC-001` v0.2 — Phases 1–4, Stories 1.1–4.1)
- [x] Builder implementation plan (Embedded in `SPEC-001` §20–§21 staged modular-monolith plan)
- [ ] Repository/context information (Greenfield project — no existing repository code yet)
- [x] Architecture documentation (`SPEC-001` §2, §10–§17)
- [ ] Existing code
- [x] Product decision journal (`PEX-001` v2.0 & iterative architectural review history)
- [ ] Other: **\*\*\*\***\_\_**\*\*\*\***

## Context Missing or Uncertain

List important context you do not have:

- Actual hosting runtime choice for the Python `SymPy` service (Vercel Python Serverless Functions vs. separate container/worker) and cold-start benchmarks.
- Exact AI provider selection for Vision/OCR vs. Socratic dialogue (abstracted behind `src/lib/ai/*`, not yet benchmarked on real K–10 handwritten pencil worksheets).
- Exact client-side STT/TTS engine choice (Web Speech API vs. cloud voice endpoint) for Story 3.3.

---

# Review Input

## Story

**Story ID:** `SPEC-001` (Stories `1.1` through `4.1`)  
**Story Title:** Longitudinal K–12 Family Learning Platform — Staged Modular Monolith Implementation Plan

## Approved Requirements

`product-experience-specification.md` (`PEX-001` v2.0) and `project-specification.md` (`SPEC-001` v0.2, §1–§31).

---

## Builder's Implementation Plan

Full Day-1 modular monolith architecture (Next.js App Router on Vercel, Neon Serverless Postgres, Vercel Blob, Python `SymPy` verification service, model-agnostic AI adapters) executed in three capability-activation phases:

- **Phase 1 (Core Foundation — Stories 1.1–1.6):** Full Neon schema, family auth & child row-level isolation, typed Python `SymPy` verifier, element-level confidence-gated homework OCR pipeline, deterministic Socratic Tutor State Machine, separated Assignment/Performance/Mastery engine, 6-layer UI personalization presets (_Explorer_ $\rightarrow$ _Studio_), and supportive `/parent` dashboard.
- **Phase 2 (Practice & Progression — Stories 2.1–2.3):** Adaptive spaced-repetition scheduler, content validation pipeline + first 3 modular React game engines (_Step-by-Step Builder_, _Spot the Bug_, _Concept Matcher_), idempotent Points/Coins economy + Trophy Room.
- **Phase 3 (Full Ecosystem — Stories 3.1–3.3):** AI Protégé Mode, remaining 3 game engines (_Boss Battle_, _Cloze_, _Speed Blitz_), custom multi-subject story campaigns + passive Family Co-Op, multi-modal STT/TTS voice loop.
- **Phase 4 (Outcome Evaluation — Story 4.1):** Staged family telemetry evaluation at Weeks 2, 4, 6, and 8.

---

## Additional Context

- Target users are four siblings in one household (`Kindergarten`, `4th`, `6th`, and `10th` grade) plus one `Parent_Admin`.
- Non-negotiable constraints prohibit LLM-only math grading, unconfirmed OCR tutoring, sibling leaderboards/pings, VARK learner labels, real-world transactional bribes, distracting elements inside the active Learning Workspace, and punitive streaks.

---

# Review Output

## 1. Plan Summary

The Builder proposes implementing a modular monolith on Next.js (Vercel), Neon (Postgres), Vercel Blob, and an isolated Python `SymPy` math verification engine. Rather than building a disposable MVP, the complete longitudinal database schema, row-level security isolation, typed verification layer, and CSS personalization token system are laid down in Phase 1, while user-facing learning and game capabilities activate progressively across Phases 1–3 before formal outcome evaluation in Phase 4.

---

## 2. Requirement Coverage

| Requirement / AC                       | Covered? | Assessment                                                                                                                                                   |
| :------------------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FR-001` / `AC-1.1.1`–`1.1.2`          | YES      | Covered in Story 1.1 with separated longitudinal tables and row-level `family_id`/`child_id` enforcement.                                                    |
| `FR-002` / `AC-1.6.1`, `3.3.1`         | YES      | Covered in Story 1.6 (4 presets + 6-layer CSS customization) and Story 3.3 (multi-modal accessibility).                                                      |
| `FR-003` / `AC-1.3.1`–`1.3.3`          | YES      | Covered in Story 1.3 with immutable raw OCR, per-element confidence gating, and signed Blob URLs.                                                            |
| `FR-004` / `AC-1.2.1`–`1.2.3`          | YES      | Covered in Story 1.2 with typed Python `SymPy` validators and restricted AST parsing (no `eval()`).                                                          |
| `FR-005` / `AC-1.4.1`–`1.4.3`          | YES      | Covered in Story 1.4 via server-side Tutor State Machine, answer-leak output guard, and clean workspace DOM checks.                                          |
| `FR-006` / `AC-1.5.1`–`1.5.3`, `2.1.1` | YES      | Covered in Stories 1.5 and 2.1 separating Assignment, Performance, and Concept Mastery + Transfer Checks.                                                    |
| `FR-007` / `AC-2.2.1`–`2.2.2`, `3.1.1` | YES      | Covered in Stories 2.2 and 3.1 with multi-stage content validation before delivering game rounds or Protégé turns.                                           |
| `FR-008` / `AC-3.2.1`–`3.2.2`          | YES      | Covered in Story 3.2 enforcing Mastery $\rightarrow$ Instructional $\rightarrow$ Campaign authority and private Family Co-Op contributions.                  |
| `FR-009` / `AC-1.6.2`, `2.3.1`         | YES      | Covered in Stories 1.6 and 2.3 with idempotent Coin ledger, Trophy Room, and non-surveillance `/parent` digest.                                              |
| `INV-001`–`INV-008`                    | YES      | Mapped explicitly across Stories 1.1–2.3 and §27 Acceptance Matrix.                                                                                          |
| `§10 Failure/Recovery`                 | PARTIAL  | Covered in Story 1.1–1.5 ACs, though async OCR job orchestration and client offline queue reconciliation need explicit implementation detail (see Findings). |

---

# 3. Findings

## FINDING-001

**Severity:** HIGH

**Category:** Integration / Reliability

**Concern:**
Story 1.3 specifies an asynchronous homework OCR ingestion job (`< 8s` p95), and Story 1.2 specifies a Python `SymPy` service (`< 500ms` p95), but the plan does not specify how long-running async OCR jobs or Python cold starts are orchestrated on Vercel serverless infrastructure.

**Why It Matters:**
Vercel serverless functions have strict execution timeouts and cold-start latency on Python runtimes. If OCR ingestion runs inside a standard synchronous API route without durable background job handling (or polling/SSE status updates), large worksheet photos or vision API retries could time out mid-flight, leaving `homework_sessions` stuck in `OCR_PENDING`.

**Evidence / Basis:**
`SPEC-001` §14 (`< 8s` OCR target, `< 500ms` `SymPy` target) and Story 1.3 (`src/app/api/homework/*`).

**Confidence:** HIGH

**Context Limitation:**
Greenfield repository; exact Vercel plan tier (Hobby vs. Pro) and deployment topology for the Python `SymPy` worker are not yet fixed.

**Recommendation:**
In Story 1.2 and Story 1.3, explicitly define: (a) a status-polling or SSE endpoint (`GET /api/homework/[id]/status`) with a stale-job timeout recovery sweep so `OCR_PENDING` never hangs indefinitely, and (b) verify Python `SymPy` warm latency during Story 1.2 (`AC-1.2.3`) before locking the hosting target.

---

## FINDING-002

**Severity:** MEDIUM

**Category:** Correctness / Security

**Concern:**
Story 1.4 (`AC-1.4.2`) relies on an output guard to detect if the LLM accidentally leaks the canonical answer during protected states (`INDEPENDENT_ATTEMPT` through `HINT_3_TARGETED`). Simple substring matching can fail when an LLM expresses an answer in an equivalent or worded form (e.g., `"0.75"`, `"three-fourths"`, or `"x equals three"` when the stored canonical answer is `"3/4"` or `"3"`).

**Why It Matters:**
If the answer-leak guard only checks exact string equality, an LLM could paraphrase the final answer during `HINT_2_NARROW`, violating `INV-004` and bypassing productive struggle.

**Evidence / Basis:**
`SPEC-001` §9 `INV-004` and Story 1.4 `AC-1.4.2`.

**Confidence:** HIGH

**Context Limitation:**
Output guard implementation details in `src/lib/tutor/state-machine.ts` are not yet written.

**Recommendation:**
In Story 1.4, combine deterministic normalization (checking canonical value, decimal/fraction equivalents from `SymPy`, and basic number-word forms) with strict structured output schemas where the LLM generates _only_ a guiding question field rather than open-ended prose during protected hint states.

---

## FINDING-003

**Severity:** MEDIUM

**Category:** Data / Concurrency

**Concern:**
Story 1.1 (`AC-1.1.2`) requires invalidating the prior child's session token when switching profiles on a shared family tablet/laptop, and Story 1.4 requires preserving active session recovery state across refreshes/interruptions.

**Why It Matters:**
On a shared household iPad used sequentially by the Kindergartener and 4th grader, stale `localStorage` recovery queues or cached React state from Child A could accidentally render or replay onto Child B's profile after a profile switch if client storage is not namespaced by `child_id`.

**Evidence / Basis:**
`SPEC-001` §10 (`SESSION_RECOVERING` client queue) and §13 (shared device profile switching).

**Confidence:** HIGH

**Context Limitation:**
Client state persistence mechanism is not yet implemented.

**Recommendation:**
Namespace all client-side recovery queues and UI caches strictly by `child_id` (e.g., `recovery_queue:${childId}`) and clear in-memory query caches atomically on profile switch in Story 1.1.

---

## FINDING-004

**Severity:** LOW

**Category:** Scope / Maintainability

**Concern:**
Story 1.1 implements the complete Neon Postgres schema for Phases 1, 2, and 3 upfront, while Phase 2–3 tables (`campaigns`, `trophy_artifacts`) remain inactive until later stories.

**Why It Matters:**
Unused tables in Phase 1 are benign and prevent painful migrations later, provided unused columns don't have overly restrictive `NOT NULL` constraints without defaults that block Phase 1 inserts.

**Evidence / Basis:**
`SPEC-001` §20 Phase 1 exit conditions and Story 1.1 `AC-1.1.1`.

**Confidence:** MEDIUM

**Context Limitation:**
Exact DDL in `src/lib/db/schema.sql` has not been generated yet.

**Recommendation:**
Ensure Phase 2/3 extension columns on shared tables (`users`, `mastery_evidence`) have safe defaults or nullable types in Story 1.1 so Phase 1 writes never fail on dormant Phase 2/3 fields.

---

# 4. Missing Considerations

## MISSING-001

**Concern:**
**Curriculum Concept Taxonomy Seeding (Cold-Start Problem):** Story 1.5 (`Central Learning & Mastery Engine`) and Story 2.2 (`Content Validation Pipeline`) reference `concept_id`, prerequisite links, and grade-level standards, but the plan does not specify how the initial K–12 concept graph is seeded or how newly parsed homework problems map to canonical `concept_id` records without creating duplicate/fragmented concept names (e.g., `"Adding Fractions"` vs. `"Fraction Addition"`).

**Why It Matters:**
If every uploaded worksheet creates a brand-new unlinked concept string, longitudinal mastery tracking and prerequisite checks across months/years will fragment.

**Confidence:** HIGH

**Suggested Check:**
Include a canonical K–12 concept & prerequisite seed dataset (or controlled taxonomy lookup + fuzzy/embedding matching step) in Story 1.1 / Story 1.5 so parsed homework problems map to stable canonical `concept_id` entries.

---

## MISSING-002

**Concern:**
**Parent PIN / Elevation Gate on Shared Devices:** On a shared home tablet, a 6th or 10th grader could navigate to `/parent` unless parent routes require an explicit PIN or re-authentication step distinct from the child profile switcher.

**Why It Matters:**
Protects parent configuration, image retention settings, and family summary boundaries (`§13 Authorization`).

**Confidence:** HIGH

**Suggested Check:**
Verify Story 1.1 and Story 1.6 enforce a separate parent PIN/password session check for all `/parent` pages and `/api/parent/*` routes.

---

# 5. Architecture / Blast Radius

## Existing Components Affected

- None (Greenfield repository).

## New Components Proposed

- Next.js App Router frontend & API routes (`src/app/*`)
- Data-access repository layer & Neon Postgres schema (`src/lib/db/*`)
- Model-agnostic AI orchestration adapters (`src/lib/ai/*`)
- Deterministic Tutor State Machine, Mastery Engine, & Economy Ledger (`src/lib/tutor/*`, `src/lib/mastery/*`, `src/lib/economy/*`)
- Isolated Python `SymPy` verification service (`services/verifier/*`)
- Six-layer CSS variable personalization system (`src/styles/themes/*`)

## Interfaces / Dependencies Changed

- Establishes internal REST/RPC contract between Next.js (`src/lib/verification/client.ts`) and Python `SymPy` verifier (`services/verifier/main.py`).
- Establishes structured Zod contracts between AI adapters and deterministic application controllers.

## Potential Blast Radius

LOW (Greenfield build with clean logical module boundaries and staged capability activation).

## Assessment

The modular monolith structure with isolated Python verification keeps deployment and debugging complexity low while protecting strict architectural boundaries between AI proposals and deterministic state transitions.

---

# 6. Testing Strategy

## Assessment

The four-tier testing strategy (Unit, Integration, Playwright E2E, Security/Dependency Scans) plus three golden-set AI Evals (§22) directly maps to the 9-category acceptance criteria in `PEX-001` and `SPEC-001` §27.

## Missing Tests

- **Shared-Device Profile Switch Cache Isolation Test:** Add an explicit E2E test verifying that switching from Child A to Child B on the same browser clears in-memory state and namespaces offline recovery queues so Child A's unsent work never bleeds into Child B's session (`FINDING-003`).
- **Equivalent-Form Answer-Leak Eval Case:** Include decimal/fraction/worded equivalents (e.g., `0.75` vs `3/4`) in `evals/golden-tutor-scenarios.json` to verify the non-leakage guard catches paraphrased answers (`FINDING-002`).

---

# 7. Plan Strengths

- **Clear Separation of Concerns:** Enforces _AI proposes, deterministic systems validate, learning engine decides_, preventing LLM hallucinations from corrupting math grading or mastery states.
- **Staged Capability Activation on Full Day-1 Schema:** Avoids building 15 half-finished features at once while preventing painful schema migrations across Phases 1–3.
- **Granular Safety Controls:** Element-level OCR confidence gating and server-controlled Tutor State Machine address real failure modes in K–12 tutoring without sacrificing usability.
- **Longitudinal & Developmental Respect:** Six-layer personalization atop 4 presets + separated Assignment/Performance/Mastery records allow one account to grow cleanly from Kindergarten through high school.

---

# 8. Overall Advisory Assessment

### REVIEW RECOMMENDED

The plan appears viable, but specific concerns should be evaluated by the Builder.

> This assessment is advisory. It does not approve or reject the plan.

---

# Builder Disposition

_(To be completed by the Builder after evaluating the advisory findings against the repository and approved specification.)_

## FINDING-001

**Disposition:**

**Builder Reason:**

**Plan Change:**

---

## FINDING-002

**Disposition:**

**Builder Reason:**

**Plan Change:**

---

## FINDING-003

**Disposition:**

**Builder Reason:**

**Plan Change:**

---

## FINDING-004

**Disposition:**

**Builder Reason:**

**Plan Change:**

---

# Revised Implementation Plan

_(To be completed by the Builder after adjudicating the advisory review.)_

---

# Final Plan Status

_(To be completed by the Builder: APPROVED FOR IMPLEMENTATION / REVISE PLAN / BLOCKED)_

## Remaining Risks

## Final Notes

---

# END OF INDEPENDENT PLAN REVIEW
