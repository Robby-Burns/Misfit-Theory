# Atlas Guides — Project Layout and Run Files

## Project layout

```text
<project repository>/          a git repository (required: commits mark every handoff)
  docs/                        project specification, PEX, any amendments (written before the flow)
  atlas/                     this package, copied in unchanged; roles read it, never edit it
  atlas-run/                 run files the roles create and maintain
  <source code, tests, ...>
```

The Builder creates `atlas-run/` on its first run by copying `atlas/templates/run/`.

## Run files

```text
atlas-run/
  state.yaml          where the flow is: position, current story, loop counters, models used
  work-plan.md        phases and stories derived from docs/ (written by the Builder)
  tooling.yaml        the project's commands and check applicability (written by the Builder)
  decisions.md        every choice a role made where docs/ did not settle it
  open-questions.md   non-blocking items for the person, plus the reason for any stop
  evidence/
    log.md            append-only index of evidence records
    E-0001.txt ...    saved command output, one file per record
  handoffs/
    PLAN/             01-builder-plan.md, 02-plan-review.md, 03-builder-disposition.md
    P1-DESIGN/        01-designer.md
    S-01/             01-builder-1.md, 02-checker-1.md, ...
    P1-GATE/          01-checker-gate.md
    FINAL/            01-finalizer.md, 02-review.md, ...
  design/             S-xx.md design handoffs (UI/UX Designer)
```

## `state.yaml`

`state.yaml` is the index; the handoff files are the record. Every role updates `state.yaml` as its last action before writing its handoff. If a role finds that `state.yaml` disagrees with the latest handoff files or git history, it rebuilds `state.yaml` from the handoffs, logs a decision, and continues; this is not a stop.

The fields are defined in `templates/run/state.yaml`. The ones every role reads:

- `position` — the workflow position (see `workflow/contracts.md`).
- `current.phase`, `current.story` — what is being worked on.
- `current.builder_pass` (1–2), `current.resolver_loop` (0–3) — loop counters; never decreased by a role.
- `next_role` and `next_handoff` — who goes next and which file they start from.
- `models` — the model each role used for the current story or phase, for the independence check.
- `settings.plan_review` — `ON` (default) or `OFF`.
- `settings.pause_at_phase_gate` — `OFF` (default) or `ON`.

## Commits

Every role that changes files ends by committing them with the message `Atlas <handoff id>: <one-line summary>` (for example `Atlas S-03/01-builder-1: build story S-03`). The handoff records that commit's SHA. The next role confirms the repository is at that commit (or a descendant) before it starts. Roles never rewrite history, force-push, or amend another role's commit.
