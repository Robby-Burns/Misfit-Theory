# Atlas Guides — State Machine

Each role moves the flow forward itself, by applying the transition below that matches its own result, updating `atlas-run/state.yaml`, and writing its handoff. A role only makes the transition that belongs to its own result; it never skips ahead.

```text
PLANNING (Builder)
  ├─ settings.plan_review ON  → PLAN_REVIEW (Plan Reviewer) → PLANNING (Builder disposition)
  └─ plan final → DESIGN (if the phase has UX stories) or BUILDING_1 (first story)

DESIGN (UI/UX Designer, once per phase, all UX stories of that phase)
  └─ designs written → BUILDING_1 (first story of the phase)
     (a story whose design came back BLOCKED is built without the blocked part, which is deferred)

BUILDING_1 (Builder) → CHECKING_1 (Checker)
  ├─ VERIFIED → STORY_VERIFIED
  └─ FAILED or UNVERIFIED → BUILDING_2 (Builder) → CHECKING_2 (Checker)
       ├─ VERIFIED → STORY_VERIFIED
       └─ FAILED or UNVERIFIED → EVALUATION (Evaluator)
            ├─ BUILDER_VALID → STORY_VERIFIED
            ├─ CHECKER_VALID → RESOLVER_LOOP_1 → EVALUATOR_VERIFICATION_1
            │    ├─ RESOLVED → STORY_VERIFIED
            │    └─ NOT_RESOLVED / UNVERIFIED (Resolver-attributable) → RESOLVER_LOOP_2 → EVALUATOR_VERIFICATION_2
            │         ├─ RESOLVED → STORY_VERIFIED
            │         └─ NOT_RESOLVED / UNVERIFIED (Resolver-attributable) → RESOLVER_LOOP_3 → EVALUATOR_VERIFICATION_3
            │              ├─ RESOLVED → STORY_VERIFIED
            │              └─ anything else → STOPPED
            ├─ REWORK_REQUIRED → STOPPED
            └─ SPEC_DEFECT → STOPPED

STORY_VERIFIED
  ├─ more stories in the phase → BUILDING_1 (next story)
  └─ last story of the phase → PHASE_GATE (Checker, same chat)

PHASE_GATE (Checker)
  ├─ PASSED, more phases → DESIGN or BUILDING_1 (next phase)
  ├─ PASSED, last phase → FINALIZING
  ├─ FAILED, first time for this phase → BUILDING_1 for gate-fix story P<n>-GATE-FIX → … → PHASE_GATE
  └─ FAILED, second time → STOPPED

FINALIZING (Finalizer)
  ├─ READY_TO_REVIEW → FINALIZATION_REVIEW (Finalization Reviewer)
  │    ├─ PASS → COMPLETE
  │    ├─ FAIL caused by the Finalizer, first time → FINALIZATION_REMEDIATION (Finalizer) → FINALIZATION_REVIEW
  │    └─ anything else → STOPPED
  └─ STOPPED → STOPPED

Any role, any position: a stop from workflow/decisions-and-stops.md → STOPPED
STOPPED → (person resolves the reason) → the same position, with counters unchanged
```

## Invariants

- At most two Builder passes per story; there is no `BUILDING_3`.
- At most three Resolver executions per story; there is no loop 4. Counters are never decreased by a role.
- An Evaluator-side evidence gap is a stop at any loop (`workflow/resolution.md`).
- After a Resolver loop, the Evaluator verifies; the Checker does not re-review Resolver work.
- One Finalizer remediation at most.
- Missing or invalid evidence never produces a passing result.
- A design handoff never proves implementation and never changes a story's status by itself.
- `STOPPED` resumes only after the person records the resolution; it never resumes automatically.
