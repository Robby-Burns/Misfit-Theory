# Work Plan Template

The Builder writes `atlas-run/work-plan.md` from `docs/` on the first run. The plan organizes the work; it never adds scope or changes acceptance criteria from `docs/`. Every story and criterion cites the `docs/` section it comes from. Status lives in `atlas-run/state.yaml`, not here.

## Phase

```text
Phase: P<n> — <name>
Objective:
Stories: S-xx, S-yy
Exit conditions (from docs/, each testable):
Checks required at the gate (names from tooling.yaml):
Runtime / database relevance:
```

## Story

```text
Story: S-xx — <title>
Phase: P<n>
Source: docs/<file> §<section>
Risk: LOW | MEDIUM | HIGH
Depends on:
Scope (in / out):
Acceptance criteria:
  AC-01: <observable, testable outcome>
  AC-02:
Failure paths that must be handled:
UX Design: REQUIRED | NOT_REQUIRED   (rationale when NOT_REQUIRED)
Design file: atlas-run/design/S-xx.md (UX stories)
```

## Planning rules

- Order stories so each one can be built and checked on its own, with dependencies first.
- Every acceptance criterion must be checkable by a different model reading the repository.
- Anything that seems necessary but isn't in `docs/` is logged as `DEFERRED` in `open-questions.md`, not planned.
- Mark a story UX-required when it adds or changes anything a user sees or does.
