# Handoff — PLAN / 01-builder-plan

```text
Unit:            PLAN
Role:            Builder
Pass / loop:     n/a
Model:           OpenCode/opencode/big-pickle
Start commit:    0f6803aabe331b8b651f06f6d959ff2e3cbc689f
End commit:      dedbcfd39618ef6a8bc2e896330323c8d38a87a0
Result:          SUBMITTED_FOR_CHECK
Design version:  n/a
```

## What I did

Created `atlas-run/` by copying `atlas/templates/run/`, read all of `docs/` (approved SPEC-001 v0.2, approved PEX-001 v3.0, advisory implementation-plan review), inspected the repository (`pyproject.toml`, `.idea/`, absence of package.json/Makefile/CI/README/source tree), and wrote the planning artifacts: `atlas-run/work-plan.md` (four phases, thirteen stories from SPEC-001 §20–§21, all acceptance criteria/verification lines, dependencies, UX flags, scope boundaries, failure paths), `atlas-run/tooling.yaml`, `atlas-run/state.yaml`, `atlas-run/decisions.md`, `atlas-run/open-questions.md`, and the permitted Atlas update `atlas/models.yaml`.

No implementation work was started. OpenCode ran no checks and created no evidence in its shell; the Hermes coordinator committed the planning/package work and ran the Atlas package consistency suite recorded as E-0001, while no app/project checks have run. The advisory review was not accepted automatically; findings are queued for Plan Reviewer review and Builder disposition. The Story 4.1 production-evidence limitation was recorded, not invented around or spec-edited.

## Results

| Criterion / checklist item / lens                                    | Result              | Evidence IDs | Note                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------- | ------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Four approved phases from SPEC-001 §20                               | SUBMITTED_FOR_CHECK | none         | P1–P4 in `atlas-run/work-plan.md`; no app/project checks.                                                                                                                                                                                                       |
| Thirteen approved stories from SPEC-001 §21                          | SUBMITTED_FOR_CHECK | none         | S-1.1 … S-4.1; no stories added, removed, or renumbered relative to §21.                                                                                                                                                                                        |
| Every acceptance criterion and its verification line                 | SUBMITTED_FOR_CHECK | none         | 29 ACs preserved verbatim with their §21 verification text.                                                                                                                                                                                                     |
| Every dependency                                                     | SUBMITTED_FOR_CHECK | none         | `Depends on` copied from §21, including `None` for S-1.1.                                                                                                                                                                                                       |
| Every UX flag                                                        | SUBMITTED_FOR_CHECK | none         | 9 `REQUIRED`, 4 `NOT_REQUIRED` with the §21 rationale.                                                                                                                                                                                                          |
| Every scope boundary, rejection/boundary condition, failure behavior | SUBMITTED_FOR_CHECK | none         | Per-story `Scope (in / out)` plus verbatim rejection/failure text.                                                                                                                                                                                              |
| Phase exit conditions                                                | SUBMITTED_FOR_CHECK | none         | Copied from §20; P4 limitation recorded in the plan and Q-002.                                                                                                                                                                                                  |
| Tooling derived from repository                                      | SUBMITTED_FOR_CHECK | none         | No commands exist yet; SPEC-001 §25-derived planned commands marked `available_now: NO` with applicability rationale.                                                                                                                                           |
| Settings: `plan_review: ON`, `pause_at_phase_gate: OFF`              | SUBMITTED_FOR_CHECK | none         | Set in `atlas-run/state.yaml`.                                                                                                                                                                                                                                  |
| Exact model assignments and cost metadata                            | SUBMITTED_FOR_CHECK | none         | In `atlas/models.yaml` and `atlas-run/state.yaml`; OpenCode cost metadata 0; Antigravity price/free quota unknown and never called free.                                                                                                                        |
| Commit / command evidence                                            | VERIFIED            | E-0001       | Hermes committed planning/package work at `dedbcfd39618ef6a8bc2e896330323c8d38a87a0` (start `0f6803aabe331b8b651f06f6d959ff2e3cbc689f`) and ran Atlas package consistency suite E-0001 (32/32, exit 0). OpenCode ran no checks; no app/project checks have run. |

## Decisions made

D-001, D-002, D-003, D-004, D-005, D-006, D-007, D-008, D-009, D-010 in `atlas-run/decisions.md`.

## Deferred / open questions

Q-001, Q-002, Q-003, Q-004, Q-005 in `atlas-run/open-questions.md`. Notably Q-002 records that S-4.1 cannot be completed in this run without production evidence.

## Where to look first

- `atlas-run/work-plan.md` — authoritative run plan derived from SPEC-001 §20–§21; compare against `docs/atlas_project_specification_spec_001.md` before accepting any advisory change.
- `atlas-run/tooling.yaml` — planned commands are not present; every check has applicability and rationale; Atlas package consistency suite E-0001 passed, and no app/project check has been run.
- `atlas-run/decisions.md` and `atlas-run/open-questions.md` — version conflict, advisory-only handling, tooling gap, shell limitation, production limitation, model/cost metadata.
- `docs/independent_implementation_plan_review_plan_review_001.md` — advisory only; review through Overall Advisory Assessment, then Builder writes `atlas-run/handoffs/PLAN/03-builder-disposition.md`.
- `atlas/models.yaml` and `atlas-run/state.yaml` — model independence and cost metadata.
- Risk: do not start app implementation before the Plan Reviewer review and Builder disposition. Later production behavior must use strict TDD (failing test first). Do not treat Antigravity as free. E-0001 covers only the Atlas package consistency suite; do not claim app/project checks or S-4.1 evidence that do not exist.

## Next

Next role: Plan Reviewer · Model rule: different from Builder — `Antigravity/Gemini 4 Neon (High)`, exact model ID unavailable; reviewer must confirm stop rule 4 against `state.yaml: models.builder`.

```text
You are the Atlas Plan Reviewer for PLAN (plan review).
Read atlas/kernel.md, then atlas/roles/plan-reviewer.md, and follow them.
Start from atlas-run/handoffs/PLAN/01-builder-plan.md at commit dedbcfd39618ef6a8bc2e896330323c8d38a87a0.
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```
