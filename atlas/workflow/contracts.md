# Atlas Guides — Contracts (authority and status vocabularies)

This file is the single definition of authority and of every status word. Other files use these words; they do not redefine them.

## Authority

1. Human-approved amendments recorded in `docs/` (for example `docs/amendments/`).
2. The Kernel (`kernel.md`) and the `workflow/` contracts.
3. The project documents in `docs/`: the project specification and, when present, the PEX. When they conflict, the project specification governs implementation detail and the PEX governs user-facing intent; the role records the conflict and its choice in `atlas-run/decisions.md`.
4. The work plan `atlas-run/work-plan.md` (derived from `docs/`; it may not change scope or acceptance criteria).
5. Role files in `roles/`.
6. Run records: `atlas-run/state.yaml`, handoffs, decisions, and open questions.
7. Evidence records in `atlas-run/evidence/` (valid only when reproducible).
8. Narrative in any handoff, which is never proof by itself.

A lower item may not override a higher one. When a role finds such a conflict, it follows the higher item and logs the conflict as a decision.

## Status vocabularies

Each vocabulary is separate. Never use a bare `READY` or `N/A`.

- **Workflow position** (`state.yaml: position`): `PLANNING`, `PLAN_REVIEW`, `DESIGN`, `BUILDING_1`, `CHECKING_1`, `BUILDING_2`, `CHECKING_2`, `EVALUATION`, `RESOLVER_LOOP_1`, `EVALUATOR_VERIFICATION_1`, `RESOLVER_LOOP_2`, `EVALUATOR_VERIFICATION_2`, `RESOLVER_LOOP_3`, `EVALUATOR_VERIFICATION_3`, `PHASE_GATE`, `FINALIZING`, `FINALIZATION_REVIEW`, `FINALIZATION_REMEDIATION`, `COMPLETE`, `STOPPED`.
- **Story status** (`state.yaml: stories.<id>.status`): `PLANNED`, `IN_PROGRESS`, `STORY_VERIFIED`, `STOPPED`.
- **Design status:** `READY_FOR_IMPLEMENTATION`, `NOT_REQUIRED`, `BLOCKED`.
- **Applicability:** `APPLICABLE`, `NOT_APPLICABLE` (always with a written rationale). A role that cannot tell decides from the repository and documents and records why; uncertainty is resolved by a logged decision, not by waiting.
- **Acceptance criterion result:** `VERIFIED`, `FAILED`, `UNVERIFIED`.
- **Lens result:** `VERIFIED`, `FAILED`, `UNVERIFIED`, `NOT_EVALUATED`. `NOT_EVALUATED` only when applicability is `NOT_APPLICABLE`.
- **Evidence state:** `VALID`, `INVALID`, `MISSING`, `STALE`.
- **Builder report:** `SUBMITTED_FOR_CHECK`, `STOPPED`.
- **Checker verdict:** `VERIFIED`, `FAILED`, `UNVERIFIED`.
- **Phase gate result:** `PASSED`, `FAILED`.
- **Evaluator adjudication:** `BUILDER_VALID`, `CHECKER_VALID`, `REWORK_REQUIRED`, `SPEC_DEFECT`.
- **Resolver report:** `SUBMITTED_FOR_VERIFICATION`, `STOPPED`.
- **Evaluator resolution verification:** `RESOLVED`, `NOT_RESOLVED`, `UNVERIFIED`.
- **Finalizer report:** `READY_TO_REVIEW`, `STOPPED`.
- **Finalization review:** `PASS`, `FAIL`, `UNVERIFIED`.
- **Evidence actor:** `BUILDER`, `PLAN_REVIEWER`, `UI_UX_DESIGNER`, `CHECKER`, `EVALUATOR`, `RESOLVER`, `FINALIZER`, `FINALIZATION_REVIEWER`.

## Test integrity and scope

- Adding focused tests is always allowed. Changing an existing test is allowed only when the story's acceptance criteria require the changed behavior, and the change keeps the test's original failure-detection intent; the role records why in its handoff. Deleting, skipping, or weakening a valid test to obtain a pass is never allowed.
- Work outside what `docs/` describes is not built. The role logs it in `atlas-run/open-questions.md` as `DEFERRED` and continues.
