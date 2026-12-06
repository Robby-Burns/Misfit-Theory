# Atlas Guides — Kernel

## Purpose

Atlas is a role-based delivery workflow for building software with AI coding agents. Every role does its own work, runs its own checks, records its own results, updates the run state, and hands off to the next role. There is no separate orchestration program. A person (or an automation such as Claude Cowork) only carries each handoff prompt to a new chat, and each judging role runs on a different model from the role whose work it judges.

The human thinking happens before the flow starts, in the project specification and Product Experience Specification (PEX) placed in the project's `docs/` folder. During the flow, roles act on those documents instead of asking.

## Operating rules

1. **Act, don't wait.** A role never waits for someone to supply paths, run commands, or approve routine steps. It reads what it needs from the repository, does the work, and continues to the end of its job.
2. **Decide and log.** When the documents don't settle something, the role picks the best option consistent with them, records the choice in `atlas-run/decisions.md`, and continues. See `workflow/decisions-and-stops.md`.
3. **Stop only for listed stops.** A role stops and asks the person only for a condition on the stop list in `workflow/decisions-and-stops.md`. Nothing else justifies a check-in.
4. **Every role ends with a handoff.** A role is finished only after it has committed its work, appended its evidence, updated `atlas-run/state.yaml`, and written a handoff file whose last section is a paste-ready prompt for the next role. See `workflow/handoff.md`.
5. **One chat per handoff.** Each handoff starts a new chat. A role never continues as a different role in the same chat. Two same-role continuations need no handoff: the Builder goes straight from planning (or plan disposition) into the first story, and the Checker goes straight from a phase's last story into the phase gate.
6. **Independence by model.** The Plan Reviewer, Checker, Evaluator, and Finalization Reviewer run on a different model from the role whose work they judge. See `models.yaml`.
7. **Evidence is reproducible, not asserted.** A claim counts only when it points to an evidence record with the exact command, commit, exit code, and saved output. A judging role reruns any check it relies on instead of trusting another role's record. See `workflow/evidence.md`.
8. **Scope comes from the documents.** Roles build what `docs/` describes. Work the documents don't call for is not built; it is logged in `atlas-run/open-questions.md` and the flow continues.
9. **Bounded loops.** At most two Builder → Checker passes per story, and at most three Resolver executions per story. These limits are never reset by a role.

## Roles

| Role                  | Does                                                                                                | Judged by                          |
| --------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Builder               | Plans the work from `docs/` (first run), then builds one story at a time                            | Checker                            |
| Plan Reviewer         | Gives an advisory review of the work plan (optional step)                                           | — (advisory)                       |
| UI/UX Designer        | Designs every UX-required story in a phase, at phase start                                          | Checker (against the built result) |
| Checker               | Tries to break each built story; runs the phase gate after a phase's last story                     | Evaluator, when disputed           |
| Evaluator             | Settles a dispute after Checker pass 2; writes the Resolution Order; verifies each Resolver attempt | —                                  |
| Resolver              | Fixes exactly the Evaluator's checklist                                                             | Evaluator                          |
| Finalizer             | Whole-project cleanup and readiness pass after the last phase                                       | Finalization Reviewer              |
| Finalization Reviewer | Independently verifies the Finalizer's work                                                         | —                                  |

The complete instructions for each role are in `roles/<role>.md`. A new chat is given only the paste-ready prompt; the prompt tells it which role file to read.

## Authority

The order of authority is defined once in `workflow/contracts.md`. In short: human-approved amendments in `docs/`, then this Kernel and the `workflow/` contracts, then the project documents in `docs/`, then the work plan, then role files, then run records. Narrative in a handoff is never proof.

## Safety rails that do not change

- No role weakens, deletes, or skips a valid test to get a pass.
- No role edits the documents in `docs/`, another role's evidence, or another role's handoff.
- No role performs a destructive, irreversible, or production action that `docs/` does not explicitly authorize.
- No role claims work it did not do, or a result it did not observe.
