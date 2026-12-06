# Atlas Guides — Phase Gate

The Checker runs the phase gate in the same chat, immediately after verifying the last story of a phase. It does not wait to be asked.

## Conditions

1. Every story in the phase is `STORY_VERIFIED` (or its unbuilt parts are logged as `DEFERRED` with a reason).
2. The full test suite and every applicable check in `atlas-run/tooling.yaml` pass at the current commit, run by the Checker.
3. The phase's exit conditions in the work plan (taken from `docs/`) are met, each with evidence.
4. No changed file falls outside the phase's stories without an explanation in a handoff.
5. Every UX-required story has a design file and a User Experience lens record.
6. Decisions logged during the phase (`decisions.md`) are consistent with `docs/`; any that aren't become gate failures.

## Report

Write `atlas-run/handoffs/P<n>-GATE/<nn>-checker-gate.md`:

```text
PHASE GATE  P<n>         Result: PASSED | FAILED
Stories and status:
Checks run (evidence IDs):
Exit conditions (each → evidence IDs):
Scope check:
Decisions reviewed (IDs, any conflicts):
Deferred items from this phase (IDs):
Failures to fix (if FAILED):
```

`PASSED` hands off to the next phase (Designer or Builder) or, after the last phase, to the Finalizer. `FAILED` hands off to the Builder with a gate-fix story; a second failure for the same phase is a stop. If `settings.pause_at_phase_gate` is `ON`, a passed gate is followed by a pause so the person can skim `decisions.md` and `open-questions.md`; by default there is no pause.
