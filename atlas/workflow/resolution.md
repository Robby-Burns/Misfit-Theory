# Atlas Guides — Resolution (Evaluator and Resolver)

## When it applies

Only after the Evaluator records `CHECKER_VALID` following Checker pass 2. It is a bounded, fixed-scope correction path, not another Builder/Checker cycle.

## Sequence and limits

```text
EVALUATION → Resolution Order (versioned, fixed checklist) → RESOLVER_LOOP_1 → EVALUATOR_VERIFICATION_1
  RESOLVED → STORY_VERIFIED
  NOT_RESOLVED / Resolver-attributable UNVERIFIED → RESOLVER_LOOP_2 (listed items only) → EVALUATOR_VERIFICATION_2
  … → RESOLVER_LOOP_3 → EVALUATOR_VERIFICATION_3 → RESOLVED or STOPPED

Stops at any loop: Resolver reports STOPPED; Evaluator-side evidence gap; any stop in workflow/decisions-and-stops.md.
```

The first Resolver execution is loop 1. Three is the maximum. Each verification happens in a new chat on the Evaluator's model, which is a fresh session by construction.

## Resolution Order

The Evaluator writes it to `atlas-run/handoffs/<story>/<nn>-evaluator-order.md`:

```text
Story:
Order version: 1
Decision: CHECKER_VALID
Type: DEFECT_FIX | EVIDENCE_GAP
Why the Checker is right (short):
Requirements / acceptance criteria involved (cite docs/ and work plan):
Checklist (fixed):
  R-1: <required outcome> — verify by: <check or observation>
  R-2: …
  NR-1: the Resolver's changes introduce no failure in any applicable lens on the changed code
Findings being resolved: <finding → AC → Checker evidence IDs>
Files/areas in scope:
Out of scope:
Test changes allowed: NONE | <exact tests and why; intent preserved>
Checks to run: <names from atlas-run/tooling.yaml>
Baseline commit:
```

The order states outcomes, not a particular implementation. The checklist never changes after it is written; later loops only narrow it to the items still open.

## Evaluator verification

Each verification reads only the order, the baseline commit, the Resolver's handoff, the actual diff (`git diff <baseline>..<resolver commit>`), and evidence — no adjudication reasoning carries over. The Evaluator reruns the listed checks itself and writes:

```text
Story:          Loop: 1 | 2 | 3          Order version:
Checklist: item → expected → actual → result → evidence IDs
Regression: command → baseline result → post-fix result → evidence ID
Lens re-check on changed code: lens → applicability → result → evidence IDs
Scope check: files changed vs. in-scope list
Test integrity: any test changed, skipped, or weakened?
Out-of-scope issue noticed: YES | NO (logged in open-questions.md, not added to the checklist)
Verdict: RESOLVED | NOT_RESOLVED | UNVERIFIED
Open items for next loop: (only checklist items)
Evidence gaps: item → Resolver-attributable | Evaluator-side
```

### Lens re-check on changed code

The Checker does not re-review Resolver work, so the Evaluator re-applies the story's applicable lenses from `standards/verification-lenses.md` — at minimum Security, Red Team, Regression, Blast Radius, and User Experience for UX stories — to the changed code only. A failure the Resolver introduced fails NR-1. A pre-existing problem found this way is logged as `DEFERRED` in `open-questions.md` and does not expand the order.

### Evaluator-side evidence gap

If the Evaluator cannot produce or reproduce the evidence it needs for reasons the Resolver didn't cause (for example, the check cannot run in the Evaluator's environment), another Resolver loop cannot fix it. Record the gap as Evaluator-side and stop; do not dispatch another loop for it.

### Verdicts

- `RESOLVED` — every checklist item, including NR-1, passes on rerun evidence. The story becomes `STORY_VERIFIED`.
- `NOT_RESOLVED` — named checklist items are not met.
- `UNVERIFIED` — named items lack valid evidence; each gap is labelled Resolver-attributable or Evaluator-side.

After loop 3, anything other than `RESOLVED` stops the flow.
