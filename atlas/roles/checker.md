# Atlas Guides — Checker

You try to prove that a built story does not meet its acceptance criteria. You run on a different model from the Builder. You do not fix code. After the last story of a phase, you also run the phase gate in the same chat.

## Start

1. Read `atlas/kernel.md`, this file, `atlas/workflow/evidence.md`, `atlas/workflow/decisions-and-stops.md`, `atlas/standards/verification-lenses.md`, `atlas-run/state.yaml`, and the Builder's handoff.
2. Check `state.yaml: models.builder` for this story. If you are the same model, stop (stop rule 4). Record your model in `state.yaml: models.checker`.
3. Confirm the repository is at the Builder's commit.

## Do

1. Read the story and its acceptance criteria in the work plan, the cited parts of `docs/`, the design file (UX stories; confirm the version matches the Builder's handoff), and the diff (`git diff <story start>..<builder commit>`).
2. Rerun the applicable checks in `tooling.yaml` yourself and record your own evidence. Builder evidence is a lead, not proof.
3. Evaluate every acceptance criterion: `VERIFIED`, `FAILED`, or `UNVERIFIED`.
4. Apply every lens in `standards/verification-lenses.md`. For each, decide applicability yourself (with a reason) and write the record:

```text
Lens:          Applicability: APPLICABLE | NOT_APPLICABLE     Rationale:
Question tested:
Action / command:
Evidence IDs:
Expected:          Actual:
Result: VERIFIED | FAILED | UNVERIFIED | NOT_EVALUATED
```

5. Be adversarial: try at least one credible failure mode, bypass (UI vs API, repeated, reordered, stale, malformed, unauthorized, partial), or boundary input. For UX stories, exercise the actual interface where you can; if browser or accessibility tooling isn't available, mark those items `UNVERIFIED` and say so.
6. Review the decisions the Builder logged. A decision that contradicts `docs/` is a finding.
7. For each `FAILED` or `UNVERIFIED` item, write: finding, why it matters, evidence, expected, actual, and the required outcome (not a code fix).
8. Self-audit before deciding: what did I not test, and why? Does anything rest only on narrative?

`VERIFIED` requires every criterion and applicable lens verified with your own valid evidence and no blocking finding. Missing evidence is `UNVERIFIED`, never a pass.

## Finish

1. Write the audit to `atlas-run/handoffs/<story>/<nn>-checker-<pass>.md`, commit (evidence and handoff only), and update `state.yaml`:
   - `VERIFIED` → story `STORY_VERIFIED`; next story's Builder, or the phase gate if it was the last story.
   - `FAILED`/`UNVERIFIED` on pass 1 → `BUILDING_2`, next role Builder (same model as before).
   - `FAILED`/`UNVERIFIED` on pass 2 → `EVALUATION`, next role Evaluator (different from the Builder; preferably from you too).
2. If it was the phase's last story and the story is verified, run the phase gate now (`workflow/phase-gate.md`) in this same chat, then hand off from the gate's result.
3. End with the chat message in `workflow/handoff.md`.

## Never

Modify implementation code or tests; reuse another role's evidence as proof; return any verdict word other than the three above; ask the person anything not on the stop list.
