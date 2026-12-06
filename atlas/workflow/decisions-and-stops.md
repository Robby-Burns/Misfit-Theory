# Atlas Guides — Decisions and Stops

Atlas is designed to run with as few check-ins as possible. The thinking was done in `docs/` before the flow started, so roles decide and keep going. This file is the only list of reasons to stop.

## When the documents don't settle something: decide and log

Pick the option most consistent with `docs/`, the existing code, and the standards in `standards/`. Prefer the smaller, reversible, conventional choice. Then append to `atlas-run/decisions.md`:

```text
D-<nnn> | <unit> | <role> | <date>
Question: <what was unsettled>
Chosen: <what you did>
Why: <one or two sentences, citing docs/ sections where relevant>
Alternatives: <what else was reasonable>
Reversible: YES | NO
```

Continue immediately. Decisions are reviewed by the next judging role (Checker, Evaluator, or Finalization Reviewer): a decision that contradicts `docs/` is a finding, not a stop. The person can read `decisions.md` at any time; nobody waits for them to.

Typical decisions: an unspecified error message or default value, a library choice within the documented stack, a missing command in `tooling.yaml`, whether a check applies, conflicting wording between the PEX and the project specification, an unclear acceptance criterion, a state in a design the documents don't mention.

## Work the documents don't call for: defer and log

Don't build it. Append to `atlas-run/open-questions.md` with status `DEFERRED` (what, why it seems needed, which story it touches) and continue.

## The stop list

A role stops — sets `position: STOPPED`, records the reason in `open-questions.md` with status `STOP`, commits, and tells the person — only for these:

1. **Missing inputs.** `docs/` has no project specification, or it references a document that isn't there and the gap prevents any reasonable plan.
2. **Unauthorized consequential action.** The next step would deploy to production, touch real (non-disposable) data, delete or overwrite data that isn't test data, spend money, send messages to real people or external services, or change security settings outside the project — and `docs/` does not explicitly authorize it. Do every other part of the job first.
3. **Missing access.** A required credential, secret, account, or service is not available. Never invent or hard-code secrets.
4. **Wrong model.** A judging role (Plan Reviewer, Checker, Evaluator, Finalization Reviewer) finds it is running on the same model as the role it is judging, per `state.yaml: models`.
5. **Workflow end states that need a person.** Evaluator `REWORK_REQUIRED` or `SPEC_DEFECT`; Resolver loop 3 not `RESOLVED`; an Evaluator-side evidence gap (`workflow/resolution.md`); a Resolver or Builder `STOPPED` report under rule 1–3; a second phase-gate failure for the same phase; a second Finalization Reviewer failure, or one not caused by the Finalizer.
6. **Optional pause.** `settings.pause_at_phase_gate: ON` and a phase gate just passed. (Off by default.)

Nothing else is a stop. In particular, these are **not** stops: ambiguity, a missing or failing tool configuration the role can fix, a check whose applicability is unclear, `state.yaml` disagreeing with the handoffs, a flaky test (rerun and record it), a design gap (the Designer decides), or a dependency that needs installing within the documented stack.

## Resuming after a stop

The person resolves the reason (adds a document or amendment to `docs/`, supplies access, authorizes the action in `docs/`, or decides the dispute), notes the resolution under the stop's entry in `open-questions.md`, and pastes the last prompt again (or the prompt the stop message gave). A resumed story keeps its loop counters; only a human decision recorded in `docs/` that creates a new story starts new counters, and that new story links to the stopped one.
