# Atlas Guides — Handoff Protocol

A handoff is how one role passes the work to the next. It is a file in `atlas-run/handoffs/` plus a short message in the chat. The person or Claude Cowork reads the message, opens a new chat on the right model in the same repository, and pastes the prompt. Nothing else is required of them.

## Routing table

The role that finishes decides the next role from its own result, using this table, and records it in `state.yaml` (`next_role`, `next_handoff`).

| Finishing role and result                                                             | Next role                                                                                                                     | Model rule                                                |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Builder, plan written, `plan_review: ON`                                              | Plan Reviewer                                                                                                                 | different from Builder                                    |
| Builder, plan written, `plan_review: OFF`                                             | UI/UX Designer if phase 1 has UX stories; otherwise the Builder continues straight into story 1 in the same chat (no handoff) | —                                                         |
| Plan Reviewer, review written                                                         | Builder (disposition, then straight into story 1 in the same chat, or hand off to the Designer)                               | same as Builder                                           |
| UI/UX Designer, phase designs written                                                 | Builder (first story of the phase)                                                                                            | —                                                         |
| Builder, story built (pass 1 or 2)                                                    | Checker                                                                                                                       | different from Builder                                    |
| Checker pass 1, `VERIFIED`                                                            | Builder (next story), or Checker runs the phase gate in the same chat if it was the phase's last story                        | —                                                         |
| Checker pass 1, `FAILED` or `UNVERIFIED`                                              | Builder (pass 2, same story)                                                                                                  | same as Builder                                           |
| Checker pass 2, `VERIFIED`                                                            | as for pass 1 `VERIFIED`                                                                                                      | —                                                         |
| Checker pass 2, `FAILED` or `UNVERIFIED`                                              | Evaluator                                                                                                                     | different from Builder; preferably different from Checker |
| Checker, phase gate `PASSED`                                                          | Designer (next phase has UX stories), Builder (next phase), or Finalizer (last phase)                                         | —                                                         |
| Checker, phase gate `FAILED`                                                          | Builder (fix the named gaps as a gate story `P<n>-GATE-FIX`)                                                                  | same as Builder                                           |
| Evaluator, `BUILDER_VALID`                                                            | Builder (next story) or phase gate as above                                                                                   | —                                                         |
| Evaluator, `CHECKER_VALID`                                                            | Resolver (loop 1)                                                                                                             | any; Builder's model is fine                              |
| Resolver, `SUBMITTED_FOR_VERIFICATION`                                                | Evaluator (verification for that loop)                                                                                        | same model as the adjudicating Evaluator, new chat        |
| Evaluator verification, `RESOLVED`                                                    | Builder (next story) or phase gate as above                                                                                   | —                                                         |
| Evaluator verification, `NOT_RESOLVED` / Resolver-attributable `UNVERIFIED`, loop < 3 | Resolver (next loop, listed items only)                                                                                       | as before                                                 |
| Finalizer, `READY_TO_REVIEW`                                                          | Finalization Reviewer                                                                                                         | different from Finalizer                                  |
| Finalization Reviewer, `FAIL` caused by the Finalizer, first time                     | Finalizer (remediation)                                                                                                       | same as Finalizer                                         |
| Finalization Reviewer, `PASS`                                                         | none — `COMPLETE`                                                                                                             | —                                                         |
| Any listed stop                                                                       | none — `STOPPED`                                                                                                              | —                                                         |

A gate-fix story (`P<n>-GATE-FIX`) follows the normal story path (Builder → Checker, up to two passes, then Evaluator/Resolver) and then the phase gate runs again. A second failed phase gate for the same phase is a stop.

## Handoff file

Write it at `atlas-run/handoffs/<unit>/<nn>-<role>[-<pass>].md` using `templates/handoff.template.md`. Sections:

1. **Header** — unit (story, phase, PLAN, FINAL), role, pass or loop, model used, start and end commit SHAs, result word.
2. **What I did** — short, factual.
3. **Results** — per acceptance criterion or checklist item: result and evidence IDs.
4. **Decisions made** — IDs from `decisions.md` added in this handoff.
5. **Deferred / open questions** — IDs from `open-questions.md` added in this handoff.
6. **Where to look first** — the files and risks the next role should start with.
7. **Next** — next role, model rule, and the paste-ready prompt.

## Paste-ready prompt

The prompt is short. It names the role, the unit, the input handoff, and the commit; everything else is in the files. Use exactly this shape:

```text
You are the Atlas <Role> for <unit> (<pass/loop>).
Read atlas/kernel.md, then atlas/roles/<role>.md, and follow them.
Start from atlas-run/handoffs/<unit>/<file>.md at commit <sha>.
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```

## Chat message at the end of a role

After writing the handoff, the role's final message in its chat is only:

```text
Atlas: <unit> <role> done — <result word>.
Next: <Next role> on a model that is <model rule>.
Prompt (also in <handoff path>):
<the paste-ready prompt>
```

When the flow is `STOPPED`, the message instead names the stop, points to the entry in `open-questions.md`, and says what the person needs to provide. When the flow is `COMPLETE`, it says so and points to the final review.
