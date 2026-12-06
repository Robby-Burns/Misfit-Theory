# Handoff — PLAN / 02-plan-review

```text
Unit:                 PLAN
Role:                 Plan Reviewer
Pass / loop:          n/a
Model:                Antigravity/Gemini 4 Neon (High) (exact model ID unavailable)
Model independence:   VERIFIED — distinct from state.yaml: models.builder (OpenCode/opencode/big-pickle); stop rule 4 satisfied
Start commit:         eaf703aef71de7d665bb105c2197b811b824c655
Reviewed plan commit: dedbcfd39618ef6a8bc2e896330323c8d38a87a0
End commit:           0bd5dadaef0a4ed5d567093dd93ae694f67458d0
Result:               PLAN REVISION RECOMMENDED (advisory)
Design version:       n/a
```

## Atlas Handoff Metadata

- **What I did:** Resumed from `STOPPED` at `PLAN_REVIEW` with counters unchanged after human resolution of `Q-006` (Alternative 1); recorded the human-reported resolution and coordinator inode/mode check under `Q-006` in `atlas-run/open-questions.md` and confirmed actual write/commit access directly. Conducted a fresh, independent advisory review of `atlas-run/work-plan.md`, `atlas-run/tooling.yaml`, `atlas-run/decisions.md`, `atlas-run/open-questions.md`, and `atlas-run/state.yaml` against `docs/atlas_project_specification_spec_001.md` (`SPEC-001` v0.2), `docs/product_experience_specification_pex_001_misfit_theory.md` (`PEX-001` v3.0), `docs/independent_implementation_plan_review_plan_review_001.md` (`PLAN-REVIEW-001`, treated as advisory only), and the actual greenfield repository. Modified no source, `docs/`, tests, `pyproject.toml`, `.idea/`, or `atlas/` files, and started no implementation.
- **Decisions made:** none (Plan Reviewer is advisory; Builder owns all plan adjudication and decisions in `03-builder-disposition.md`).
- **Deferred / open questions:** `Q-006` resolved (Alternative 1 — direct write/commit confirmed); `Q-001` remains `DEFERRED` pending Builder disposition (`atlas-run/handoffs/PLAN/03-builder-disposition.md`); `Q-002`–`Q-005` remain `DEFERRED`.
- **Evidence IDs:** `E-0002` (repository inspection, `Q-006` inode/mode/commit verification, template boundary check, and `state.yaml` verification on commit `0bd5dadaef0a4ed5d567093dd93ae694f67458d0+dirty`; greenfield repository — no application build/test scripts exist yet per `atlas-run/tooling.yaml`).
- **Provider metadata honesty note:** Builder is `OpenCode/opencode/big-pickle` (OpenCode provider cost metadata is `0`; metadata only). Plan Reviewer is `Antigravity/Gemini 4 Neon (High)` (exact provider model ID unavailable; Antigravity price and free quota are unknown — never claim Antigravity is free).
- **Where to look first:** Start with `FINDING-001` (S-1.1 scope vs. `tooling.yaml` staging/bootstrap mismatch), `FINDING-002` (S-1.4 `AC-1.4.3` forward dependency on S-1.6 presets), `FINDING-003` (missing Day-1 tables & `PEX-001` §9.3 concept taxonomy seeding), `FINDING-004` (unmapped `docs/` requirements including `XD-007`, grade promotion, COPPA export/delete, _Quick Practice_, and §15 telemetry), `FINDING-005` (local-only verification gaps & Blob storage adapter boundary), and the independent assessment table for `PLAN-REVIEW-001` in `# 3. Findings`.

---

> ## IMPORTANT — ADVISORY REVIEW ONLY
>
> This document is an **independent advisory review** of the Builder's work plan (`atlas-run/work-plan.md`) and tooling profile (`atlas-run/tooling.yaml`).
>
> **Review findings are not authoritative instructions.** The reviewer does not approve, reject, rewrite the plan, or authorize implementation. **The approved specification and PEX in `docs/` remain authoritative. The Builder owns disposition and the final implementation plan.**
>
> Per `atlas/templates/extended/implementation-plan-review.extended.template.md`, this review covers only reviewer-owned sections through **# 8. Overall Advisory Assessment** and stops before Builder-owned sections (`# Builder Disposition`, `# Revised Implementation Plan`, `# Final Plan Status`), which the Builder completes in `atlas-run/handoffs/PLAN/03-builder-disposition.md`.

---

# Context Limitations

## Context Available

- [x] Approved story/specification (`docs/atlas_project_specification_spec_001.md`, `SPEC-001` v0.2, APPROVED 2026-11-25)
- [x] Builder implementation plan (`atlas-run/work-plan.md`, `atlas-run/tooling.yaml`, `atlas-run/handoffs/PLAN/01-builder-plan.md` at `dedbcfd39618ef6a8bc2e896330323c8d38a87a0`)
- [x] Repository/context information (actual greenfield workspace inspected: `pyproject.toml`, `docs/`, `atlas/`, `atlas-run/`, `.idea/`, git history through `eaf703aef71de7d665bb105c2197b811b824c655`)
- [x] Architecture documentation (`SPEC-001` §1–§31; `atlas/kernel.md`, `atlas/workflow/*`, `atlas/roles/*`, `atlas/models.yaml`)
- [x] Existing code (confirmed greenfield: only `pyproject.toml` with `dependencies = []`; no `package.json`, no `src/`, no `services/`, no `evals/`, no `Makefile`, no CI configs)
- [x] Product decision journal (`docs/product_experience_specification_pex_001_misfit_theory.md`, `PEX-001` v3.0, APPROVED 2026-11-25; `atlas-run/decisions.md` `D-001`–`D-010`; `atlas-run/open-questions.md` `Q-001`–`Q-006`)
- [x] Other: Prior advisory review (`docs/independent_implementation_plan_review_plan_review_001.md`, `PLAN-REVIEW-001`), brand visual assets in `docs/` (`Misfit Theory Gritty Brand Identity Board.png`, `Misfit Theory Punk Collage.png`), run state (`atlas-run/state.yaml`), evidence log (`atlas-run/evidence/log.md` with `E-0001`), and coordinator stop record (`atlas-run/handoffs/PLAN/02-plan-review-stopped.md`).

## Context Missing or Uncertain

- **Execution-environment runtime capabilities for Builder & Checker:** `D-004` and `tooling.yaml` note that OpenCode's planning shell lacked Git/Node/Python while Hermes executed commands and commits. Whether the Hermes/Checker execution environment provides Node.js, Python `>=3.12`, Playwright browser binaries, and a disposable local PostgreSQL runtime (local `postgres`, container, or embedded `pglite`) **cannot be determined from supplied context** and must be verified before `S-1.1`.
- **Offline vs. online package/audit registry access:** Given the no-real-services constraint, whether `npm install`, `pip install`, `npm audit`, and `pip-audit` can reach external registries or require offline caches **requires verification**.
- **Version mismatch between `PEX-001` v3.0 and `SPEC-001` v0.2:** `PEX-001` v3.0 (§1.6, §7.3) references `SPEC-001` v0.3, while the repository contains `SPEC-001` v0.2 (which cites `PEX-001` v2.0). Whether an external `SPEC-001` v0.3 existed beyond `PEX-001` v3.0's `XD-007` brand/manifesto addition **cannot be determined from supplied context**; `D-001` properly applies `contracts.md` §3 precedence without editing `docs/`.
- **Production hosting & vendor parameters:** Vercel plan tier, Python `SymPy` production runtime topology, Vision/LLM vendor APIs, and production STT/TTS engine choices are deferred and out of scope for this local-only run.

---

# Review Input

## Story

**Story ID:** `PLAN` (`P1`–`P4`, Stories `S-1.1` through `S-4.1`)  
**Story Title:** Misfit Theory — Longitudinal K–12 Family Learning Platform Work Plan & Tooling Profile

## Approved Requirements

- `docs/atlas_project_specification_spec_001.md` (`SPEC-001` v0.2, §1–§31)
- `docs/product_experience_specification_pex_001_misfit_theory.md` (`PEX-001` v3.0, §1–§10)
- Active run constraints recorded in `atlas-run/tooling.yaml` and `atlas-run/decisions.md` (`D-005`): no deployment, no production access, no live external services, and no real child data; strict TDD for later production behavior.

## Builder's Implementation Plan

- `atlas-run/work-plan.md` (4 phases `P1`–`P4`, 13 stories `S-1.1`–`S-4.1`, 29 acceptance criteria, UX flags, dependencies, scope boundaries, failure paths, phase exit conditions, and `P4`/`S-4.1` limitation note).
- `atlas-run/tooling.yaml` (15 planned check commands marked `available_now: NO` with applicability rationales and run constraints).
- `atlas-run/decisions.md` (`D-001`–`D-010`) and `atlas-run/open-questions.md` (`Q-001`–`Q-006`).

## Additional Context

- Greenfield repository verified directly: only `pyproject.toml` (metadata only, `dependencies = []`), `docs/`, `atlas/`, `atlas-run/`, and `.idea/` exist.
- Prior advisory review `docs/independent_implementation_plan_review_plan_review_001.md` (`PLAN-REVIEW-001`) was written against `SPEC-001` v0.2 / `PEX-001` v2.0 before `atlas-run/` existed. Its findings (`FINDING-001`–`004`, `MISSING-001`–`002`, and 2 missing tests) were not auto-accepted (`D-002`) and are independently assessed below.
- Phase 1 contains 3 UX-required stories (`S-1.3`, `S-1.4`, `S-1.6`); under Atlas `workflow/design.md`, after Builder disposition completes, the flow routes to UI/UX Designer (`P1-DESIGN`) before `BUILDING_1` starts.

---

# Review Output

## 1. Plan Summary

The Builder derived `atlas-run/work-plan.md` faithfully from `SPEC-001` §20–§21 across four phases (`P1` Core Longitudinal Foundation `S-1.1`–`S-1.6`; `P2` Adaptive Spaced Repetition, Core Games, & Bounded Economy `S-2.1`–`S-2.3`; `P3` Protégé Mode, Remaining Games, Story Campaigns, & Voice `S-3.1`–`S-3.3`; `P4` Outcome Evaluation `S-4.1`), preserving all 13 stories, 29 acceptance criteria, UX flags (9 `REQUIRED`, 4 `NOT_REQUIRED`), dependencies, and phase exit conditions verbatim without editing `docs/` or auto-accepting `PLAN-REVIEW-001`. In `atlas-run/tooling.yaml`, the Builder honestly documented the absent codebase and scripts, marked all 15 `SPEC-001` §25 checks `APPLICABLE` (`available_now: NO`), marked `deployment_target` `NOT_APPLICABLE` due to the no-deployment constraint, and logged the `S-4.1` production-evidence limitation in `D-005` and `Q-002`.

---

## 2. Requirement Coverage

| Requirement / AC                             | Covered?                        | Assessment                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FR-001` / `AC-1.1.1`–`AC-1.1.2`             | PARTIAL                         | **Confirmed:** Schema tables and child-scoped `family_id`/`child_id` session isolation are mapped to `S-1.1`, but `FR-001` grade promotion (archiving prior academic-year assignments while retaining 100% of mastery/Points/Coins/trophies) and parent child-profile CRUD have no AC.                                                          |
| `FR-002` / `AC-1.6.1`, `AC-3.3.1`            | YES                             | Covered across `S-1.6` (4 presets + 6-layer customization + WCAG AA contrast) and `S-3.3` (multi-modal keyboard/touch/voice accessibility without single-mode lock-in).                                                                                                                                                                         |
| `FR-003` / `AC-1.3.1`–`AC-1.3.3`             | PARTIAL                         | **Confirmed:** Immutable raw OCR, per-element confidence gating, and signed Blob URL TTL purge are mapped to `S-1.3`, but async job status polling / stale `OCR_PENDING` timeout recovery (`FINDING-007`) and local Blob adapter strategy (`FINDING-005`) are unspecified.                                                                      |
| `FR-004` / `AC-1.2.1`–`AC-1.2.3`             | YES                             | Covered in `S-1.2` for all 8 typed verification categories, AST safety (no `eval()`/`exec()`), `<500ms` p95 latency, and `VERIFICATION_UNAVAILABLE` fallback. Minor spec enum discrepancy (`requires_rubric_or_parent_check` in §8 vs. `unverified_manual_review` in §7/§11/`AC-1.2.2`) should be settled by a logged decision (`MISSING-005`). |
| `FR-005` / `AC-1.4.1`–`AC-1.4.3`             | PARTIAL                         | **Confirmed:** Server-controlled Tutor State Machine, output guard, parallel worked examples, and clean workspace are mapped to `S-1.4`, but `AC-1.4.3` ("across all presets") cannot be tested before `S-1.6` (`FINDING-002`), and equivalent/paraphrased answer-leak detection needs explicit hardening (`FINDING-006`).                      |
| `FR-006` / `AC-1.5.1`–`AC-1.5.3`, `AC-2.1.1` | PARTIAL                         | **Confirmed:** Separated records, transfer checks, misconceptions, non-VARK representation logging, and adaptive spaced repetition are covered in `S-1.5` and `S-2.1`, but `PEX-001` §9.3 Day-1 canonical K–12 concept taxonomy seeding is omitted (`FINDING-003`).                                                                             |
| `FR-007` / `AC-2.2.1`–`AC-2.2.2`, `AC-3.1.1` | PARTIAL                         | **Confirmed:** Content validation, 6 game engines, Mastery Mode (`S-2.1`), and Protégé Mode (`S-3.1`) are mapped, but _Quick Practice_ entry mode (`XD-004`, referenced as S-3.2 fallback) and the static validated fallback problem bank (`§10`, `S-2.2`) have no owning story or scope (`FINDING-004`).                                       |
| `FR-008` / `AC-3.2.1`–`AC-3.2.2`             | PARTIAL                         | **Confirmed:** Multi-subject story campaigns, authority hierarchy, and private Family Co-Op are mapped to `S-3.2`, but `S-3.2` omits explicit dependencies on `S-1.3` (active homework) and `S-2.1` (due spaced-repetition concepts).                                                                                                           |
| `FR-009` / `AC-1.6.2`, `AC-2.3.1`            | PARTIAL                         | **Confirmed:** Supportive `/parent` dashboard and idempotent Coin economy / Trophy Room are mapped to `S-1.6` and `S-2.3`, but parent retention-window configuration (`Q-004`), COPPA one-click child data export/deletion (`§3`, `§13`), and concurrent Coin balance locking (`FINDING-008`) are unmapped.                                     |
| `XD-001`–`XD-006` (`PEX-001` §6.3)           | YES                             | Explicitly traced in `work-plan.md` across `S-1.4`, `S-1.6`, `S-2.2`, `S-2.3`, and `S-3.2`.                                                                                                                                                                                                                                                     |
| `XD-007` (`PEX-001` v3.0 Brand/Ethos)        | NO                              | **Confirmed:** `D-001` adopts `PEX-001` v3.0 for user-facing intent, yet `XD-007` (_Misfit Theory_ manifesto, positive "Misfit" framing guardrail for Kindergarten/younger learners) and the two brand image boards in `docs/` are traced to zero stories or design handoffs (`FINDING-004`).                                                   |
| `INV-001`–`INV-008` (§9)                     | YES                             | Mapped across `S-1.1`–`S-3.2` and Phase 1–3 exit conditions; `INV-004` and `INV-007` need explicit hardening for paraphrased answers and shared-device client state (`FINDING-006`).                                                                                                                                                            |
| `§10` Failure, Recovery, & Fallback          | PARTIAL                         | **Confirmed:** `VERIFICATION_UNAVAILABLE`, `OCR_MANUAL_FALLBACK`, `TUTOR_GUARD_INTERVENED`, and `AI_DEGRADED_FALLBACK` are covered, but `SESSION_RECOVERING` (encrypted client offline mutation queue with `idempotency_key` + automatic reconnect replay) has no owning story or verification criterion (`FINDING-004`, `FINDING-006`).        |
| `§11` Guardrails                             | YES                             | Content sanitization, AI non-mutation, low-confidence escalation, and retry/hint caps are represented across `S-1.3`–`S-3.2`.                                                                                                                                                                                                                   |
| `§12` Memory & `§13` Security/Data           | PARTIAL                         | **Confirmed:** Server isolation, signed URLs, and session rotation are present; missing `audit_logs` table/AC, Parent PIN/re-auth elevation gate on shared devices (`FINDING-006`), client cache isolation (`FINDING-006`), and one-click parent export/deletion (`FINDING-004`).                                                               |
| `§14` Performance / Reliability              | PARTIAL                         | **Confirmed:** `AC-1.2.3` tests `<500ms` p95 `SymPy` latency, but neither `S-1.3` (`<8s` p95 async OCR) nor `S-1.4` (`<1.5s` p95 tutor TTFT) includes a latency verification criterion despite §27 mapping them (`MISSING-002`).                                                                                                                |
| `§15` Observability & Outcome Evidence       | PARTIAL                         | **Confirmed:** `§15` is cited in story metadata, but no Phase 1–3 story has an AC verifying the 11 structured JSON log fields or 11 product telemetry events; `/parent` telemetry export is scoped only to blocked `S-4.1` (`FINDING-004`).                                                                                                     |
| `§16` Integrations & `§17` Portability       | PARTIAL                         | **Confirmed:** `src/lib/ai/*` and `src/lib/db/*` boundaries are verified in `AC-1.1.3`, but Vercel Blob lacks a storage adapter boundary (`src/lib/storage/*`), risking direct vendor coupling and untestable `AC-1.3.3` locally (`FINDING-005`).                                                                                               |
| `§22` Testing & Evals / `§25` Tooling        | PARTIAL                         | **Confirmed:** Planned commands and golden sets are documented in `tooling.yaml`, but command staging clashes with `S-1.1` scope, no story owns `evals/*`, and single-command `evals` isn't phase-scoped (`FINDING-001`, `FINDING-005`).                                                                                                        |
| `P4` / `S-4.1` (`AC-4.1.1`–`AC-4.1.4`)       | NO (Blocked by run constraints) | **Confirmed:** Honestly recorded in `work-plan.md`, `D-005`, and `Q-002`. Also note `S-4.1` scope includes editing `product-experience-specification.md` (§8.2, §8.4), which conflicts with `atlas/kernel.md` safety rail prohibiting roles from editing `docs/` (`MISSING-004`).                                                               |

---

# 3. Findings

## FINDING-001

**Severity:** HIGH

**Category:** Scope / Testing

**Status:** Confirmed from supplied context and repository

**Concern:**
`atlas-run/work-plan.md` defines narrow `SPEC-001` §21 file lists for every story paired with `Out: Anything not listed`, while `atlas-run/tooling.yaml` requires foundational build, lint, type-check, test, security, and DB migration commands to be introduced in `S-1.1`—including Python commands targeting `services/verifier` before `S-1.2` exists—and no story owns `evals/*` or app bootstrap/test files.

**Why It Matters:**
This guarantees immediate rework and Builder ↔ Checker scope disputes starting at `S-1.1`:

1. In the confirmed greenfield repo (`pyproject.toml` has only 5 lines with `dependencies = []`), `S-1.1` cannot satisfy `tooling.yaml` (`install`, `test`, `lint`, `format_check`, `type_check`, `build`, `frontend_build`, `security`, `secret_scan`, `db_fresh_setup`) without creating `package.json`, `tsconfig.json`, `next.config.*`, linter/formatter/test configs, `pyproject.toml` `[project.optional-dependencies]`, migration runners, test files (`tests/*`), and minimal Next.js App Router entrypoints—all of which `S-1.1`'s literal `Out: Anything not listed` forbids.
2. `tooling.yaml` lines 21–25 chain Python commands onto `S-1.1` (`python -m pip install -e .[dev]`, `python -m pytest services/verifier/tests`, `python -m ruff check services/verifier`, `python -m mypy services/verifier`), yet `pyproject.toml` defines no `[dev]` extra and `services/verifier` is not created until `S-1.2`. Running `tooling.yaml` checks at `S-1.1` will fail on missing paths/dependencies.
3. No story's `Scope (in)` includes `evals/golden-tutor-scenarios.json`, `evals/golden-ocr-worksheets.json`, or `evals/golden-protege-transfer.json`, nor auth/homework/workspace App Router page routes (`src/app/api/auth/*`, `src/app/layout.tsx`, etc.).

**Evidence / Basis:**
Confirmed directly in repository and run files:

- `pyproject.toml` (lines 1–5: `dependencies = []`, no optional `dev` group, no tool config);
- Repository root contains no `package.json`, `src/`, `services/`, `evals/`, or `tests/`;
- `atlas-run/work-plan.md` `S-1.1` (lines 80–81: `In: src/lib/db/schema.sql, src/lib/db/repositories/*, src/lib/auth/*, src/lib/ai/adapter.ts`; `Out: Anything not listed`);
- `atlas-run/tooling.yaml` (lines 21–35, 38–52: `introduced_in: "S-1.1"` for `install`, `lint`, `format_check`, `build`, `frontend_build`, `security`, `secret_scan`, `dependency_check`, `db_fresh_setup`, and chained `services/verifier` checks).

**Confidence:** HIGH

**Context Limitation:**
None for the mismatch itself (confirmed in repository and plan files). Exact Node/Python package versions and Hermes shell binaries require Builder verification at `S-1.1`.

**Recommendation:**
During Builder disposition (`03-builder-disposition.md`):

1. Explicitly permit story-relevant tests, shared tooling/scaffold manifests, and route entrypoints within `work-plan.md` (with `S-1.1` owning Node/TypeScript project bootstrap + DB migration harness + minimal Next.js shell, and `S-1.2` owning Python `pyproject.toml` `[dev]` / `services/verifier` tooling).
2. Stage `tooling.yaml` commands so Python verifier checks (`pytest`, `ruff`, `mypy`, `pip-audit`) activate in `S-1.2` rather than breaking `S-1.1`.
3. Assign explicit ownership for each golden-set eval file (`evals/golden-ocr-worksheets.json` in `S-1.3`, `evals/golden-tutor-scenarios.json` in `S-1.4`, `evals/golden-protege-transfer.json` across `S-2.2`/`S-3.1`) and add phase-scoped eval scripts (`evals:p1`, `evals:p2`, `evals:p3`) so Phase 1 Gate does not fail on unbuilt Phase 3 Protégé evals.

---

## FINDING-002

**Severity:** HIGH

**Category:** Architecture / Testing (Ordering & Dependencies)

**Status:** Confirmed from supplied context

**Concern:**
`Story S-1.4` (`AC-1.4.3`) requires `"E2E DOM assertion test across all presets"`, but the four UI presets (_Explorer_, _Adventurer_, _Challenger_, _Studio_) are not built until `Story S-1.6`, which transitively depends on `S-1.4` (`S-1.4` → `S-1.5` → `S-1.6`). Additional undeclared story dependencies exist in Phases 1–3.

**Why It Matters:**
At `S-1.4` Checker review, the four presets do not yet exist in the codebase, creating a circular verification dependency: `S-1.4` cannot pass `"across all presets"` as written without either pulling preset work out of `S-1.6` (violating scope) or failing Checker verification (`FAILED` / `UNVERIFIED`). Secondary dependency omissions also risk integration rework:

- `S-1.4` implements `TRANSFER_CHECK` transitions in `state-machine.ts` before `S-1.5` builds `transfer-validator.ts` (`S-1.5` depends on `S-1.4`).
- `S-2.2` (`AC-2.2.2`: render inside `LearningWorkspace`) omits an explicit direct dependency on `S-1.4`.
- `S-3.2` (`AC-3.2.1`: active homework and due concepts govern chapter checkpoints) omits explicit dependencies on `S-1.3` (homework) and `S-2.1` (spaced-repetition due concepts).
- `S-3.3` (`AC-3.3.1`: every core workflow operable via keyboard/touch/voice) omits explicit dependencies on `S-1.3`, `S-1.4`, `S-2.1`, `S-2.2`, and `S-3.2`.

**Evidence / Basis:**
Confirmed in `atlas-run/work-plan.md`:

- `S-1.4` lines 157, 167–168 (`Depends on: Story 1.1, Story 1.2, Story 1.3`; `AC-1.4.3 Verification: E2E DOM assertion test across all presets`);
- `S-1.5` line 184 (`Depends on: Story 1.1, Story 1.2, Story 1.4`);
- `S-1.6` line 210 (`Depends on: Story 1.1, Story 1.5`; delivers the 4 presets in `src/styles/themes/*`);
- `S-2.2` line 258, `S-3.2` line 329, `S-3.3` line 354.

**Confidence:** HIGH

**Context Limitation:**
None — directly confirmed in `atlas-run/work-plan.md` and `SPEC-001` §21.

**Recommendation:**
In Builder disposition, clarify the staged verification rule (logged in `decisions.md`, without altering any `SPEC-001` AC):

1. Either establish the 4 CSS preset token stubs earlier or specify that `S-1.4` verifies `AC-1.4.3` workspace purity on the base workspace and `S-1.6` + Phase 1 Gate (`P1-GATE`) execute the full 4-preset E2E DOM matrix for `AC-1.4.3`.
2. Define a typed `TransferCheckValidator` interface in `S-1.4` that `S-1.5` (`transfer-validator.ts`) implements, avoiding rework in `state-machine.ts`.
3. Add the missing functional dependencies (`S-1.4` on `S-2.2`; `S-1.3` and `S-2.1` on `S-3.2`; `S-3.2` on `S-3.3`) so execution and regression scopes are explicit.

---

## FINDING-003

**Severity:** HIGH

**Category:** Data / Architecture

**Status:** Confirmed from supplied context (independently confirming and expanding prior advisory `MISSING-001`)

**Concern:**
`S-1.1` (`AC-1.1.1`) aims to ship the complete Day-1 longitudinal Postgres schema, yet omits core relational entities required by `SPEC-001` §3, §9, §12, §13, §15 and omits the Day-1 canonical K–12 curriculum concept taxonomy & prerequisite seed explicitly called for in `PEX-001` §9.3.

**Why It Matters:**

1. **Incomplete Day-1 schema causes cascading migrations:** `AC-1.1.1` names 10 tables (`assignments`, `activity_performances`, `concept_mastery`, `mastery_evidence`, `misconception_logs`, `ocr_extractions`, `tutor_sessions`, `economy_ledger`, `trophy_artifacts`, `campaigns`), omitting:
   - `families`, `child_profiles` (or `users`), and `sessions` (needed for `FR-001`, `family_id`/`child_id` foreign keys, and §13 token rotation);
   - `concepts` and `concept_prerequisites` (needed for `FR-006`, `AC-2.2.1`, `AC-3.2.1`);
   - `spaced_repetition_schedule` (explicitly named in `SPEC-001` §12);
   - `homework_sessions` / `homework_items` (referenced in `INV-003`: `confidence`, `has_semantic_conflict`, `confirmed_by_user`, plus Blob signed-URL/TTL metadata for `AC-1.3.1`/`AC-1.3.3`);
   - `audit_logs` (mandated by `SPEC-001` §13 for `403` security violations, parent exports/deletions, mastery transitions, and Coin transactions);
   - `telemetry_events` / `family_coop_expeditions` (needed for `§15` and `S-3.2`).
2. **Concept taxonomy cold-start fragmentation:** Without a Day-1 canonical `concepts` + `concept_prerequisites` seed and concept-resolution lookup (e.g., mapping OCR-extracted topics to canonical IDs), worksheets will generate duplicate/unlinked concept strings (`"Adding Fractions"` vs. `"Fraction Addition"`), breaking longitudinal mastery (`S-1.5`), spaced repetition (`S-2.1`), curriculum validation (`S-2.2`), and campaign prerequisite enforcement (`S-3.2`).

**Evidence / Basis:**
Confirmed in `docs/` and `atlas-run/work-plan.md`:

- `docs/product_experience_specification_pex_001_misfit_theory.md` §9.3 line 313: _"Seed canonical K–12 curriculum concept taxonomy & prerequisites on Day 1 to avoid duplicate/fragmented concept strings across uploaded worksheets."_
- `docs/atlas_project_specification_spec_001.md` §9 `INV-003` (`homework_item`), §12 (`spaced_repetition_schedule`), §13 (`audit logs`), §23 (`(family_id, child_id, concept_id)` and `next_review_at` indexing);
- `atlas-run/work-plan.md` `S-1.1` lines 84–85 and `S-1.5` lines 186–195 (no mention of `concepts`, `audit_logs`, `spaced_repetition_schedule`, or taxonomy seeding).

**Confidence:** HIGH

**Context Limitation:**
Exact DDL (`src/lib/db/schema.sql`) has not yet been written; Builder must ensure all required Day-1 tables and indexes are included in `S-1.1`.

**Recommendation:**
In `S-1.1` (schema & seed) and `S-1.5` (concept resolution):

1. Include the full relational foundation in `src/lib/db/schema.sql` (`families`, `child_profiles`, `sessions`, `concepts`, `concept_prerequisites`, `homework_sessions`, `homework_items`, `spaced_repetition_schedule`, `audit_logs`, `telemetry_events`, `family_coop_expeditions` alongside the 10 tables in `AC-1.1.1`) plus the §23 composite indexes on `(family_id, child_id, concept_id)` and `next_review_at`.
2. Add a deterministic Day-1 K–12 concept & prerequisite seed dataset (covering K, 4th, 6th, and 10th grade core math/ELA/science domains) and a canonical concept-matching lookup in `S-1.1`/`S-1.5`.

---

## FINDING-004

**Severity:** HIGH

**Category:** Correctness / Scope (Unmapped `docs/` Requirements)

**Status:** Confirmed from supplied context

**Concern:**
Multiple explicit requirements in `PEX-001` v3.0 and `SPEC-001` v0.2 are not mapped to any story acceptance criterion in Phases 1–3 of `atlas-run/work-plan.md`, creating silent requirement drops before implementation begins.

**Why It Matters:**
If unmapped requirements are discovered only at Phase Gate or Finalization, they will trigger gate failures (`P<n>-GATE-FIX`) or rework across multiple stories. Confirmed unmapped requirements:

1. **`PEX-001` v3.0 `XD-007` (_Misfit Theory_ Brand Voice & Positive Framing) + `docs/` brand boards:** Although `D-001` makes `PEX-001` v3.0 authoritative for user-facing intent, neither `XD-007` (_"DON'T JUST ACCEPT IT. FIGURE IT OUT."_ manifesto + positive framing guardrail for Kindergarten/younger learners) nor the two visual brand assets in `docs/` (`Misfit Theory Gritty Brand Identity Board.png`, `Misfit Theory Punk Collage.png`) are referenced anywhere in `work-plan.md` or queued for `P1-DESIGN`.
2. **`FR-001` Grade Promotion & Child Profile Management (`SPEC-001` §3, §8):** Promoting `grade_level` must archive prior academic-year assignment clutter while retaining 100% of `concept_mastery`, `points_total`, `coins_balance`, and `trophy_artifacts`; `Parent_Admin` must create/manage child profiles and configure image retention (`Q-004`). None of these have a story AC.
3. **`SPEC-001` §3 & §13 COPPA One-Click Parent Data Export & Deletion:** Required by §13 (`Privacy / Compliance`) and §13 (`Audit / Traceability`), but absent from `S-1.1`, `S-1.3`, and `S-1.6`.
4. **`FR-007` / `XD-004` _Quick Practice_ Entry Mode & Static Validated Problem Bank (`§10`, `S-2.2`):** _Mastery Mode_ is in `S-2.1` and _Campaign Mode_ in `S-3.2`, yet _Quick Practice_ (explicitly named as `S-3.2`'s fallback target and one of the 3 core entry modes) and the static validated concept problem bank (`S-2.2` fallback) have no owning story.
5. **`SPEC-001` §15 System Observability & Product Telemetry:** Zero Phase 1–3 stories include a verification check for the 11 mandatory structured JSON log fields or 11 product telemetry events (and `/parent` telemetry export sits exclusively inside blocked `S-4.1`, even though §26 Definition of Done requires outcome-evidence instrumentation to be built and verified).

**Evidence / Basis:**
Confirmed in `docs/product_experience_specification_pex_001_misfit_theory.md` (§1.1, §1.4, §6.3 `XD-007`), `docs/atlas_project_specification_spec_001.md` (§3, §8 `FR-001`/`FR-007`, §10, §13, §15, §26), `docs/` file listing (two `.png` brand boards), `atlas-run/decisions.md` (`D-001`), and `atlas-run/work-plan.md` (`S-1.1`–`S-4.1`).

**Confidence:** HIGH

**Context Limitation:**
None — directly verified against `docs/` and `atlas-run/work-plan.md`.

**Recommendation:**
Without inventing out-of-spec scope or modifying `docs/`, the Builder should decide and log in `03-builder-disposition.md` / `decisions.md` how each `docs/` requirement is assigned to existing Phase 1–3 stories (or explicitly deferred with human visibility if intentionally omitted):

- Route `XD-007` and the two `docs/` brand boards to `P1-DESIGN` (`S-1.3`, `S-1.4`, `S-1.6`) and verify positive onboarding/brand copy in `S-1.6`.
- Assign structured JSON logger + telemetry emitter foundations to `S-1.1` and emit/verify story-specific events in each subsequent story (`S-1.3`–`S-3.2`), plus `/parent` telemetry export, profile management, grade promotion, retention config, and COPPA export/delete to `S-1.1` (API/repo) & `S-1.6` (`/parent` UI).
- Assign _Quick Practice_ entry flow to `S-1.4` (or `S-1.6`) and the static fallback problem bank to `S-2.2` (with minimal P1 fallback deck for `AI_DEGRADED_FALLBACK`).

---

## FINDING-005

**Severity:** HIGH

**Category:** Integration / Testing (Local-Only Run Verification & Portability)

**Status:** Confirmed from supplied context and repository

**Concern:**
The run constraints forbid deployment, production access, and live external services (no live Neon, Vercel Blob, Vision/LLM, or cloud voice APIs), yet `work-plan.md` and `tooling.yaml` lack concrete local verification mechanisms for four external dependencies: (a) local PostgreSQL harness (`AC-1.1.1`), (b) Vercel Blob storage adapter (`AC-1.3.3`), (c) offline/mock boundaries for §22 golden-set evals (`AC-1.3.2`, `AC-1.4.2`, `AC-2.2.1`, `AC-3.1.1`), and (d) network-dependent `npm audit` / `pip-audit`.

**Why It Matters:**

1. **Untestable `AC-1.3.3` & vendor coupling:** `SPEC-001` §17 mandates adapters for AI (`src/lib/ai/*`) and DB (`src/lib/db/*`), but omits a storage adapter boundary for Vercel Blob. Importing `@vercel/blob` directly in `src/app/api/homework/*` will make signed-URL `403` and TTL purge tests (`AC-1.3.3`) unrunnable locally without live Blob credentials.
2. **Immediate `UNVERIFIED` risk on `AC-1.1.1`:** `tooling.yaml` line 51 warns that if a disposable local DB harness is unavailable, `AC-1.1.1` is `UNVERIFIED`. Without committing early to an executable local Postgres mechanism (e.g., local PostgreSQL daemon or in-process Postgres such as `pglite` where supported), `S-1.1` risks blocking at Checker.
3. **Dispute risk on §22 Evals:** Golden-set evals run with synthetic/mock AI responses prove deterministic guardrails (answer-leak guard, state machine, OCR confidence gate, transfer validator) but cannot measure live LLM prompt quality or real handwriting OCR accuracy. If this verification boundary is not declared explicitly in `tooling.yaml` / `decisions.md`, Checker and Builder may dispute whether mock-backed evals satisfy §22.
4. **Offline audit failure:** `npm audit --audit-level=high` and `pip-audit` require outbound network access by default; in a sandboxed/no-external-services environment, they may fail with network errors rather than security findings.
5. **TDD shell workflow (`D-004`):** `tooling.yaml` line 64 notes OpenCode lacks Node/Python/Git while requiring strict TDD (failing test first). The Builder needs a confirmed execution loop (whether via Builder shell or Hermes runner) to execute red-green-refactor cycles honestly.

**Evidence / Basis:**
Confirmed in `atlas-run/tooling.yaml` (lines 27–35, 51–52, 60–65), `atlas-run/decisions.md` (`D-003`, `D-004`, `D-005`), and `SPEC-001` §16, §17, §22.

**Confidence:** HIGH

**Context Limitation:**
Actual installed binaries (`node`, `python3`, `postgres`, `playwright`) and outbound network availability in the Hermes/Checker shell **require verification** by the Builder/coordinator before `S-1.1`.

**Recommendation:**

1. Add a storage adapter boundary (`src/lib/storage/*`, env-selected between local signed-URL/TTL implementation for dev/test and Vercel Blob adapter for production) in `S-1.1`/`S-1.3`, and enforce it via the same import-boundary lint rule as `src/lib/ai/*` and `src/lib/db/*`.
2. Specify and verify the disposable local Postgres harness in `S-1.1` before writing migrations.
3. Explicitly document in `tooling.yaml` that local golden-set evals test deterministic guards/validators against recorded/adversarial synthetic fixtures (marking live-model quality evals as deferred until authorized live AI testing, per `§22` re-run trigger).
4. Document fallback handling if `npm audit` / `pip-audit` fail solely due to offline environment restrictions (never falsely claiming a pass).

---

## FINDING-006

**Severity:** HIGH

**Category:** Security / Data / Concurrency

**Status:** Confirmed risk from `docs/` & `work-plan.md` (independently confirming prior advisory `FINDING-002`, `FINDING-003`, `MISSING-002`, plus newly identified `SymPy` DoS & internal auth risks)

**Concern:**
Four high-impact security and isolation failure modes are under-specified in `atlas-run/work-plan.md` and could bypass `INV-002`, `INV-004`, `INV-007`, and `SPEC-001` §13–§14 even if the literal story descriptions are implemented naively:

1. **Paraphrased / Equivalent Answer Leakage (`INV-004`, `S-1.4` `AC-1.4.2` — prior `FINDING-002`):** Exact substring matching on canonical answers misses mathematically equivalent or worded leaks (`"0.75"` vs `"3/4"`, `"\frac{3}{4}"`, `"three-fourths"`, `"2x+6"` vs `"2(x+3)"`, `"x equals 3"`).
2. **Shared-Device Client Storage / Cache Bleed Across Profile Switches (`INV-007`, `§10`/`§13`, `S-1.1` & `S-1.4` — prior `FINDING-003`):** On a shared family iPad/laptop, rotating server tokens on profile switch (`AC-1.1.2`) does not prevent Child A's un-replayed `SESSION_RECOVERING` offline queue or in-memory React/router cache from rendering or replaying under Child B's profile unless client storage is namespaced by `child_id`, encrypted/cleared on switch, and rejected server-side if a replayed mutation's `child_id` mismatches the active session.
3. **Parent Elevation / PIN Gate on Shared Devices (`§13`, `S-1.1` & `S-1.6` — prior `MISSING-002`):** Switching from a `Child_Learner` profile to `/parent` or `/api/parent/*` on a shared device requires explicit `Parent_Admin` credential/PIN re-authentication issuing a distinct server-verified `Parent_Admin` session scope—not merely a client-side profile toggle.
4. **Python `SymPy` Expression-Bomb DoS & Internal Service Auth (`§13`, `§14`, `S-1.2` `AC-1.2.2`–`AC-1.2.3` — new finding):** Even with `eval()`/`exec()` banned and restricted AST parsing in place, mathematically valid inputs such as `9**9**9**9`, `(x+1)**100000`, or `factorial(10**9)` can cause exponential CPU/memory exhaustion in `SymPy`'s `parse_expr`/`simplify`/`factor` unless input length caps, AST node/exponent limits, and hard per-request execution timeouts (worker/subprocess isolation) are enforced. Additionally, `SPEC-001` §13 mentions internal service tokens: `services/verifier/main.py` must authenticate requests from Next.js via an env-configured shared token so it is not an unauthenticated compute endpoint.

**Why It Matters:**
`INV-002`, `INV-004`, and `INV-007` are zero-tolerance guardrails in `PEX-001` §2.3 and `SPEC-001` §9. Discovering any of these four vulnerabilities during Checker's Security / Red Team lens (`atlas/standards/verification-lenses.md`) will trigger mandatory rework (`BUILDING_2` or `EVALUATION`).

**Evidence / Basis:**
Confirmed in `SPEC-001` §9 (`INV-002`, `INV-004`, `INV-007`), §10 (`SESSION_RECOVERING`), §12 (`encrypted client session state`), §13 (`Parent_Admin credentials + child profile PIN/session switching`, `internal service tokens`), §14 (`<500ms` p95), and `atlas-run/work-plan.md` (`S-1.1`, `S-1.2`, `S-1.4`, `S-1.6`).

**Confidence:** HIGH

**Context Limitation:**
No application code exists yet (`src/` and `services/` absent); these are architectural/security design requirements that should be locked before implementation rather than retrofitted.

**Recommendation:**

- **`S-1.1` & `S-1.6`:** Enforce server-issued distinct `Parent_Admin` session elevation (PIN/password re-auth) for all `/parent` and `/api/parent/*` routes; namespace all client caches and `SESSION_RECOVERING` offline queues by `child_id`; clear in-memory caches on profile switch; bind offline payloads to `child_id` and reject session mismatches with `403`.
- **`S-1.2`:** Enforce strict expression length limits, AST depth/exponent bounds, hard per-verification timeout (`<3s` worker cap), and internal token auth header (`X-Verifier-Token`) on `services/verifier/main.py`.
- **`S-1.4`:** Combine structured LLM output schemas (guiding question field only in protected states) with deterministic answer-leak checks covering canonical string, LaTeX/normalized numeric & symbolic equivalence via `SymPy`, and basic number-word forms; verify `PARALLEL_WORKED_EXAMPLE` uses distinct numbers from the assigned problem.

---

## FINDING-007

**Severity:** MEDIUM

**Category:** Reliability / Integration

**Status:** Confirmed gap in `work-plan.md` (independently assessing prior advisory `FINDING-001`)

**Concern:**
`S-1.3` requires asynchronous homework worksheet OCR ingestion (`<8s` p95 per `SPEC-001` §14; `OCR_PENDING` state per `PEX-001` §5), and `S-1.2` requires `<500ms` p95 `SymPy` latency (`AC-1.2.3`), but `work-plan.md` does not specify async job lifecycle tracking, client status polling/SSE (`GET /api/homework/[id]/status`), or stale-job timeout recovery to prevent worksheets from remaining stuck in `OCR_PENDING`.

**Why It Matters:**
If OCR processing runs inline in an upload request or crashes mid-flight without a state machine and stale-job sweep, child worksheets can hang indefinitely in `OCR_PENDING` instead of transitioning cleanly to `OCR_FAILED` → `OCR_MANUAL_FALLBACK` (`SPEC-001` §10). Note that while prior `FINDING-001` also emphasized Vercel serverless Python cold-start benchmarks, live Vercel deployment is forbidden in this run; therefore, live cold-start topology benchmarking must be deferred while local async job durability and local warm-latency benchmarking remain directly actionable.

**Evidence / Basis:**
Confirmed in `SPEC-001` §10 (`OCR_FAILED` → `OCR_MANUAL_FALLBACK`), §14 (`<8s` OCR p95, `<500ms` `SymPy` p95), `PEX-001` §5 (`OCR_PENDING`), and `atlas-run/work-plan.md` `S-1.2`–`S-1.3`.

**Confidence:** HIGH

**Context Limitation:**
Live Vercel serverless timeout/cold-start behavior cannot be benchmarked under the current no-deployment constraint.

**Recommendation:**
In `S-1.3`, explicitly include an async ingestion status endpoint (`GET /api/homework/[id]/status`), durable status transitions (`OCR_PENDING` → `OCR_NEEDS_CONFIRMATION` | `OCR_READY` | `OCR_FAILED`), and a stale-job timeout recovery check that transitions hung jobs to `OCR_MANUAL_FALLBACK` while preserving the uploaded image reference. In `S-1.2`, benchmark local `SymPy` latency against the `<500ms` p95 bar (`AC-1.2.3`) and log live hosting topology validation as deferred.

---

## FINDING-008

**Severity:** MEDIUM

**Category:** Data / Concurrency / Maintainability

**Status:** Plausible risk (incorporating prior advisory `FINDING-004` + S-2.3 economy concurrency)

**Concern:**
Two database-layer design details are currently unspecified and prone to subtle failures across phases:

1. **Economy concurrency & balance/cap atomicity (`S-2.3`, `AC-2.3.1`):** Enforcing daily/session Coin earn caps and preventing negative Coin balances purely in application code without a database transaction + row-level lock (`SELECT ... FOR UPDATE` on child wallet/aggregate) and `CHECK (coins_balance >= 0)` constraint allows concurrent earn/spend requests to race past caps or drive negative balances.
2. **Dormant Phase 2–3 schema columns (`S-1.1`, prior `FINDING-004`):** Laying down the full Day-1 schema in `S-1.1` could cause Phase 1 insert failures if Phase 2/3 columns on shared tables (`child_profiles`, `mastery_evidence`, etc.) carry `NOT NULL` constraints without safe defaults.

**Why It Matters:**
`AC-2.3.1` explicitly requires concurrency/retry idempotency tests, rejection of negative balances at both schema and API layers, and atomic rollback on DB failure; fixing race conditions or rigid DDL constraints after Phase 1 repositories are written causes avoidable schema/repository rework.

**Evidence / Basis:**
`atlas-run/work-plan.md` `S-1.1` (`AC-1.1.1`) and `S-2.3` (`AC-2.3.1`, Rejection & Failure Behavior); `SPEC-001` §9 `INV-008`, §10.

**Confidence:** MEDIUM

**Context Limitation:**
Exact SQL DDL (`src/lib/db/schema.sql`) and ledger implementation (`src/lib/economy/ledger.ts`) do not exist yet.

**Recommendation:**
In `S-1.1` DDL: (a) enforce `UNIQUE (family_id, child_id, idempotency_key)` on `economy_ledger` and `mastery_evidence`, (b) enforce `CHECK (coins_balance >= 0)` at schema level, and (c) ensure all dormant Phase 2–3 columns on Phase 1 tables are nullable or have safe defaults verified by Phase 1 insert tests. In `S-2.3`: perform cap checks and debit/credit mutations inside serialized/row-locked DB transactions.

---

## Independent Assessment of Supplied Advisory Review (`PLAN-REVIEW-001`)

Per the review mandate, every item in `docs/independent_implementation_plan_review_plan_review_001.md` was independently verified against `docs/`, `atlas-run/work-plan.md`, `atlas-run/tooling.yaml`, and the actual greenfield repository (it is advisory and not authoritative):

| Prior Advisory Item                                                                                             | Prior Severity | Independent Assessment                                                                                               | Rationale & Disposition Context                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PLAN-REVIEW-001` `FINDING-001` (Async OCR & Python cold starts)                                                | HIGH           | **Confirmed (Partially Scoped)** — downgraded to MEDIUM for local-only run (see `FINDING-007`)                       | Async OCR status endpoint + stale `OCR_PENDING` recovery sweep is a confirmed gap in `S-1.3`. Live Vercel serverless cold-start topology benchmarking is out of scope under the current no-deployment run constraint and should be deferred; local `SymPy` `<500ms` p95 benchmark remains required in `S-1.2`.          |
| `PLAN-REVIEW-001` `FINDING-002` (Paraphrased/equivalent answer leaks)                                           | MEDIUM         | **Confirmed — Elevated to HIGH** (merged into `FINDING-006`)                                                         | `INV-004` is a zero-tolerance guardrail (`PEX-001` §2.3). Exact substring matching will miss decimal/fraction/LaTeX/worded equivalents (`0.75` vs `3/4`); requires `SymPy` equivalence normalization + structured guiding-question output schemas in `S-1.4`.                                                           |
| `PLAN-REVIEW-001` `FINDING-003` (Shared-device client cache / offline queue leakage)                            | MEDIUM         | **Confirmed — Elevated to HIGH** (merged into `FINDING-006`)                                                         | Directly grounded in `SPEC-001` §10 (`SESSION_RECOVERING`), §12, §13, and `INV-007`. Rotating server tokens alone does not isolate shared-tablet `localStorage`/React caches or un-replayed offline mutations; requires `child_id` namespacing, cache purge on switch, and server-side `child_id` validation on replay. |
| `PLAN-REVIEW-001` `FINDING-004` (Dormant Phase 2–3 DDL constraints)                                             | LOW            | **Plausible — Retained as LOW/MEDIUM DDL hygiene** (merged into `FINDING-008`)                                       | Valid preventive check for Day-1 schema design in `S-1.1` (nullable or defaulted dormant columns + Phase 1 insert tests), though not a structural defect by itself.                                                                                                                                                     |
| `PLAN-REVIEW-001` `MISSING-001` (Concept taxonomy seeding cold-start)                                           | HIGH           | **Confirmed — Elevated to full HIGH Finding** (see `FINDING-003`)                                                    | Not merely a missing consideration—explicitly stated in `PEX-001` §9.3 (_"Seed canonical K–12 curriculum concept taxonomy & prerequisites on Day 1"_), yet absent from `S-1.1` `AC-1.1.1` and `S-1.5`. Must be addressed with `concepts`/`concept_prerequisites` schema + seed.                                         |
| `PLAN-REVIEW-001` `MISSING-002` (Parent PIN / elevation gate on shared devices)                                 | HIGH           | **Confirmed — Elevated to HIGH Security Finding** (merged into `FINDING-006`)                                        | Directly required to enforce `SPEC-001` §13 (`Parent_Admin` credentials + child profile switching) and `S-1.6` `403` guard on shared household tablets.                                                                                                                                                                 |
| `PLAN-REVIEW-001` §6 Missing Tests (2 tests: Profile-Switch Cache Isolation + Equivalent-Form Answer-Leak Eval) | —              | **Confirmed & Retained** (included in `# 6. Testing Strategy` below alongside additional newly identified test gaps) | Both tests directly validate `INV-007` and `INV-004` and prevent realistic failure modes.                                                                                                                                                                                                                               |

---

# 4. Missing Considerations

## MISSING-001

**Concern:**
**Phase 1 UX Design Gate (`P1-DESIGN`) Sequencing & Brand Inputs:** Phase 1 includes three `UX Design: REQUIRED` stories (`S-1.3`, `S-1.4`, `S-1.6`). Under Atlas `workflow/design.md` and `workflow/state-machine.md`, after Builder finishes Plan Disposition (`03-builder-disposition.md`), the Builder must hand off to the **UI/UX Designer** (`position: DESIGN`, `P1-DESIGN`) to produce `atlas-run/design/S-1.3.md`, `S-1.4.md`, and `S-1.6.md` before `BUILDING_1` starts—yet `01-builder-plan.md` and `work-plan.md` do not highlight the `docs/` brand boards (`Misfit Theory Gritty Brand Identity Board.png`, `Misfit Theory Punk Collage.png`) or `XD-007` positive framing guardrails as required inputs to `P1-DESIGN`.

**Why It Matters:**
If the Designer is not pointed to `PEX-001` v3.0 `XD-007` and the brand boards, Phase 1 UI designs may miss the approved _Misfit Theory_ identity or risk negative/intimidating framing for the Kindergarten learner (_Explorer_ preset).

**Confidence:** HIGH

**Suggested Check:**
Confirm in `03-builder-disposition.md` that Builder hands off to `ui_ux_designer` for `P1-DESIGN` (not directly to `S-1.1`) and explicitly points the Designer to `PEX-001` v3.0 (`XD-001`, `XD-002`, `XD-003`, `XD-007`) and both brand PNGs in `docs/`.

---

## MISSING-002

**Concern:**
**Untested Performance Latency Targets in `S-1.3` and `S-1.4` (`SPEC-001` §14):** `SPEC-001` §14 defines three p95 targets—Math Verification `<500ms` (`verifier_latency_ms`), Tutor First Token `<1.5s` (`tutor_ttft_ms`), and Async OCR Ingestion `<8s` (`ocr_job_duration_ms`)—and §27 maps them to `AC-1.2.3`, `AC-1.3.1`, and `AC-1.4.1`. However, only `AC-1.2.3` contains a latency verification requirement; `S-1.3` and `S-1.4` contain no telemetry/latency check.

**Why It Matters:**
Even though live AI/OCR API latency cannot be measured locally in this run, emitting `verifier_latency_ms`, `tutor_ttft_ms`, and `ocr_job_duration_ms` telemetry fields and verifying overhead locally ensures §14/§15 instrumentation is not forgotten until Finalization.

**Confidence:** HIGH

**Suggested Check:**
Verify that `S-1.3` and `S-1.4` emit `ocr_job_duration_ms` and `tutor_ttft_ms` in structured logs/telemetry and assert local controller/streaming overhead within budget using deterministic mocks.

---

## MISSING-003

**Concern:**
**Prompt/Input Sanitization & Size Limits for Student Inputs (`SPEC-001` §6, §11):** `SPEC-001` §6 specifies a `2,000 char` max on tutor/Protégé turns, `10MB` max + JPEG/PNG/WebP MIME validation on worksheet uploads (note magic-byte verification, not just filename/Content-Type), and age-appropriate sanitization on custom campaign themes (`AC-3.2.1`), plus prompt-injection defenses so a student cannot coerce the tutor into revealing answers or mutating state (`AC-1.4.1`).

**Why It Matters:**
Relying solely on client-side file extensions or unvalidated text lengths leaves upload routes and LLM prompts exposed to oversized payloads, disguised non-image uploads, and adversarial prompt injection.

**Confidence:** HIGH

**Suggested Check:**
Verify server-side magic-byte MIME validation + `10MB` cap in `S-1.3`, server-side `2,000 char` limit + adversarial prompt-injection test cases in `S-1.4` and `S-3.1`, and theme sanitization unit tests in `S-3.2`.

---

## MISSING-004

**Concern:**
**Phase 3 → Phase 4 (`S-4.1`) Workflow Transition & `docs/` Immutability Conflict:** `work-plan.md` properly documents that `S-4.1` cannot collect production telemetry in this run (`Q-002`). Two specific Atlas contract collisions should be anticipated now:

1. `S-4.1` Scope (`SPEC-001` §21) lists modifying `product-experience-specification.md` (§8.2, §8.4), which directly collides with `atlas/kernel.md` safety rail (`"No role edits the documents in docs/"`).
2. Under `atlas/workflow/state-machine.md`, once `P3` Phase Gate passes, the flow advances to `P4` (`S-4.1`) before `FINALIZING`. Without a human amendment or explicit stop transition (Stop Rule 2) at `P4`, the run cannot reach `FINALIZING` cleanly.

**Why It Matters:**
Anticipating this boundary during planning avoids an unexpected procedural snag after Phase 3 completes and preserves clean Atlas governance.

**Confidence:** HIGH

**Suggested Check:**
Keep `S-4.1` unchanged (per `D-005`/`Q-002`), note the `docs/` immutability conflict in `03-builder-disposition.md` / `open-questions.md`, and plan for a human-resolved Stop Rule 2 or `docs/amendments/` record before Phase 4 execution.

---

## MISSING-005

**Concern:**
**Internal `SPEC-001` Enum Naming Mismatch for Unsupported Math Types (`S-1.2`):** `SPEC-001` §8 `FR-004` says unsupported/open-ended types return `requires_rubric_or_parent_check`, whereas `SPEC-001` §7, §11, and §21 `AC-1.2.2` specify `unverified_manual_review`.

**Why It Matters:**
Inconsistent status enum strings between the Python `SymPy` verifier (`services/verifier/*`) and TypeScript client (`src/lib/verification/client.ts`) can cause schema validation failures or Checker disputes.

**Confidence:** HIGH

**Suggested Check:**
Log a small decision in `atlas-run/decisions.md` standardizing on `unverified_manual_review` (per `AC-1.2.2`, §7, §11) and mapping UI display copy appropriately, without editing `docs/`.

---

# 5. Architecture / Blast Radius

## Existing Components Affected

- None (confirmed greenfield repository containing only `docs/`, `atlas/`, `atlas-run/`, `.idea/`, and a metadata-only `pyproject.toml`).

## New Components Proposed

- **Next.js App Router Modular Monolith (`src/app/*`, `src/lib/*`, `src/components/*`, `src/styles/themes/*`):**
  - Data access & Neon Postgres schema (`src/lib/db/*`)
  - Family/child auth, session rotation, and `Parent_Admin` elevation (`src/lib/auth/*`)
  - Model-agnostic AI proposal adapters (`src/lib/ai/*`)
  - Recommended: Private object storage adapter (`src/lib/storage/*`) isolating Vercel Blob from route handlers (`FINDING-005`)
  - Homework OCR pipeline & confirmation gate (`src/lib/ocr/*`, `src/app/api/homework/*`, `src/components/homework/OcrConfirmationGate.tsx`)
  - Deterministic Socratic Tutor State Machine, Protégé mode, & clean Learning Workspace (`src/lib/tutor/*`, `src/app/api/tutor/*`, `src/components/workspace/LearningWorkspace.tsx`)
  - Central Mastery Engine, misconceptions, transfer validator, & spaced repetition (`src/lib/mastery/*`, `src/app/mastery/*`)
  - Content validation pipeline & 6 modular React game engines (`src/lib/content/*`, `src/components/games/*`)
  - Idempotent Points/Coins economy ledger, Shop, Trophy Room, & supportive Parent Dashboard (`src/lib/economy/*`, `src/components/economy/*`, `src/app/parent/*`)
  - Custom multi-subject campaigns & passive Family Co-Op (`src/lib/campaigns/*`, `src/components/campaigns/*`)
  - Six-layer CSS personalization & multi-modal voice/accessibility (`src/styles/themes/*`, `src/components/personalization/*`, `src/lib/voice/*`, `src/components/accessibility/*`)
- **Isolated Python `SymPy` Verification Service (`services/verifier/*` + `src/lib/verification/client.ts`):** Restricted AST parsing and typed math/rule verification without `eval()`.
- **Golden-Set Evaluation Suite (`evals/*`):** Deterministic fixture suites for Tutor, OCR, and Protégé/Transfer checks.

## Interfaces / Dependencies Changed

- Internal HTTP/RPC contract between Next.js (`src/lib/verification/client.ts`) and Python `SymPy` service (`services/verifier/main.py`), requiring env-driven internal auth token and `<3s` timeout + single retry contract.
- Structured Zod proposal contracts between `src/lib/ai/*` and deterministic controllers (`ocr`, `tutor`, `content`, `campaigns`).
- Recommended: Storage adapter contract (`src/lib/storage/*`) decoupling `src/app/api/homework/*` from `@vercel/blob` for local signed-URL/TTL testability.
- Cross-story contract between `S-1.4` (`state-machine.ts`) and `S-1.5` (`transfer-validator.ts`) for `TRANSFER_CHECK` transitions.

## Potential Blast Radius

**LOW (Current Greenfield State) → HIGH (Longitudinal Data & Guardrail Sensitivity Once Built)**

## Assessment

The overarching modular monolith + isolated Python `SymPy` architecture is sound, coherent, and well-suited to enforce the Core Operating Law (_AI proposes, deterministic systems validate, learning engine decides_). The primary architectural rework risks are **boundary and staging gaps** in the current plan—specifically: (1) missing bootstrap/config/eval/route ownership vs. `Out: Anything not listed` (`FINDING-001`), (2) incomplete Day-1 relational schema + missing concept taxonomy seed (`FINDING-003`), (3) missing storage adapter abstraction for Vercel Blob (`FINDING-005`), and (4) forward dependency of `S-1.4` `AC-1.4.3` on `S-1.6` presets (`FINDING-002`). Resolving those in Builder disposition keeps blast radius contained across Phases 1–3.

---

# 6. Testing Strategy

## Assessment

The four-tier testing strategy (`vitest` unit/integration, `pytest` for Python `SymPy`, Playwright E2E across all 4 presets, security/dependency scans) plus three golden-set eval suites (`SPEC-001` §22, `atlas-run/tooling.yaml`) aligns well with `SPEC-001` §27 and strict TDD discipline.

### Tooling & `NOT_APPLICABLE` Audit (`atlas-run/tooling.yaml`)

- **No improperly waived checks:** All 15 checks in `check_applicability` are accurately marked `APPLICABLE` with `available_now: "NO"` and grounded rationales.
- **`deployment_target: NOT_APPLICABLE` is justified:** Explicitly supported by the user constraint forbidding deployment and production access in this run.
- **Confirmed `tooling.yaml` staging defects to fix before `S-1.1`:**
  1. `test`, `lint`, `format_check`, `type_check`, `security`, and `dependency_check` bundle Node + Python `services/verifier` commands via `&&` starting at `S-1.1`, even though `services/verifier` is not created until `S-1.2` and `pyproject.toml` has no `[dev]` extra (`FINDING-001`).
  2. `evals` is a single un-phased command (`npm run evals`), which will fail at Phase 1 Gate if it invokes Phase 2/3 Protégé/Transfer evals before `S-2.2`/`S-3.1` exist.
  3. `npm audit` / `pip-audit` network dependency and local disposable Postgres harness availability (`db_fresh_setup`) are unverified (`FINDING-005`).
  4. `D-004` / `tooling.yaml` line 64 notes OpenCode's planning shell lacks Git/Node/Python; confirm how strict TDD failing-test-first runs will be executed in implementation stories (`S-1.1`+).

## Missing Tests

1. **Shared-Device Profile Switch Client-Cache & Offline-Queue Isolation Test (`S-1.1` / `S-1.4`, `INV-007`):** E2E + integration test confirming that switching Child A → Child B clears in-memory caches, namespaces `SESSION_RECOVERING` offline queues by `child_id`, and returns `403` if a stale Child A queued mutation replays under Child B's session (confirms `PLAN-REVIEW-001` missing test).
2. **Equivalent-Form & Paraphrased Answer-Leak Eval Cases (`S-1.4`, `INV-004`):** Include decimal/fraction (`0.75` vs `3/4`), LaTeX (`\frac{3}{4}`), algebraic (`2x+6` vs `2(x+3)`), and worded (`"three-fourths"`) leak attempts in `evals/golden-tutor-scenarios.json` (confirms `PLAN-REVIEW-001` missing test).
3. **`SymPy` Expression-Bomb & Internal Auth Security Tests (`S-1.2`, `INV-002` / §13–§14):** Fuzz tests with pathological math expressions (`9**9**9**9`, `(x+1)**100000`, deep nested parentheses) verifying bounded CPU/memory rejection within timeout, plus `401`/`403` test when `X-Verifier-Token` is missing/invalid.
4. **Parent PIN Elevation & Child `/api/parent/*` Denial Tests (`S-1.1` / `S-1.6`, §13):** Verify that a child profile session cannot access `/parent` pages or `/api/parent/*` (including export/delete/retention endpoints) without explicit `Parent_Admin` re-authentication (`403`).
5. **Async OCR Stale-Job Timeout Recovery & Magic-Byte Upload Tests (`S-1.3`, §10):** Verify that disguised non-image files (e.g., script renamed `.png`) and `>10MB` files are rejected server-side, and that a hung `OCR_PENDING` job recovers to `OCR_MANUAL_FALLBACK` with the raw image preserved.
6. **Concurrent Economy Earn-Cap & Spend Race Tests (`S-2.3`, `INV-008`):** Parallel concurrent requests testing simultaneous Coin awards (daily/session cap enforcement + `idempotency_key` deduplication) and concurrent Coin spends ensuring zero negative balances under DB transaction rollback.
7. **`SESSION_RECOVERING` Offline Mutation Queue & Reconnect Replay Test (`S-1.4` / `S-1.5` / `S-2.3`, §10):** Fault-injection test simulating DB/network drop during problem attempt/evidence/economy writes, verifying local encrypted queue storage and idempotent replay on reconnect without duplicate mastery increments or double Coins.
8. **Concept Taxonomy Resolution & Grade-Promotion Preservation Tests (`S-1.1` / `S-1.5` / `S-1.6`, `FR-001` / `PEX-001` §9.3):** Verify equivalent topic labels resolve to canonical `concept_id` records without fragmentation, and promoting `grade_level` archives prior assignments while retaining 100% of mastery, Points, Coins, and trophies.

---

# 7. Plan Strengths

- **Faithful Spec Traceability Without Scope Creep:** All 4 phases, 13 stories (`S-1.1`–`S-4.1`), 29 acceptance criteria, UX flags, and exit conditions map cleanly 1:1 to `SPEC-001` §20–§21 without altering `docs/` or auto-accepting advisory findings (`D-002`, `D-007`).
- **Honest Greenfield & Constraint Reporting:** `atlas-run/tooling.yaml`, `decisions.md`, and `open-questions.md` accurately report the absence of code/scripts (`available_now: NO`), avoid claiming unrun checks, record the `S-4.1` production-evidence limitation without weakening criteria (`D-005`, `Q-002`), and preserve model/cost metadata honestly (`D-006`, `Q-005`).
- **Strong Core Architecture & Invariant Alignment:** Staged capability activation atop a full Day-1 relational schema, deterministic `SymPy` verification, element-level OCR gating, server-controlled Socratic state machine, and separated Assignment/Performance/Mastery records directly address the project's highest cognitive-science and child-safety risks.
- **No Premature Check Waivers:** All 15 technical/security/eval checks in `tooling.yaml` remain `APPLICABLE`, with only `deployment_target` marked `NOT_APPLICABLE` for a documented run constraint.

---

# 8. Overall Advisory Assessment

### PLAN REVISION RECOMMENDED

One or more confirmed findings (`FINDING-001` through `FINDING-006`) should result in targeted updates to `atlas-run/work-plan.md`, `atlas-run/tooling.yaml`, and `atlas-run/decisions.md` during Builder disposition before `P1-DESIGN` and `S-1.1` implementation begin—specifically resolving the `S-1.1` scope vs. `tooling.yaml` bootstrap/staging clash, the `S-1.4` → `S-1.6` preset verification dependency inversion, missing Day-1 schema tables and `PEX-001` §9.3 concept taxonomy seeding, unmapped `docs/` requirements (including `PEX-001` v3.0 `XD-007` and §15 telemetry), the local Blob storage adapter / verification boundaries, and high-priority security/isolation guardrails (`INV-004`, `INV-007`, Parent PIN elevation, `SymPy` DoS/auth).

> This assessment is advisory. It does not approve or reject the plan, and it does not authorize implementation. Per `atlas/templates/extended/implementation-plan-review.extended.template.md`, this reviewer output ends here; Builder-owned sections (`Builder Disposition`, `Revised Implementation Plan`, and `Final Plan Status`) belong to the Builder in `atlas-run/handoffs/PLAN/03-builder-disposition.md`.

---

## Next

Next role: Builder (plan disposition) · Model rule: same as Builder — `OpenCode/opencode/big-pickle`.

```text
You are the Atlas Builder for PLAN (plan disposition).
Read atlas/kernel.md, then atlas/roles/builder.md, and follow them.
Start from atlas-run/handoffs/PLAN/02-plan-review.md at commit 0bd5dadaef0a4ed5d567093dd93ae694f67458d0.
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```
