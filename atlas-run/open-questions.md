# Open questions

Items for the person. `DEFERRED` items never block the flow; a `STOP` item explains why the flow stopped and what is needed to resume. Append only; when resolved, add a `Resolution:` line under the entry.

<!-- Q-001 | DEFERRED | S-01 | Builder
What:
Why it seems needed:
Touches:
Resolution: -->

<!-- Q-002 | STOP (rule 3) | S-04 | Builder
What is needed:
Everything else done: YES | NO
Resume with: paste the prompt in atlas-run/state.yaml (stop.resume_prompt)
Resolution: -->

Q-001 | DEFERRED | PLAN | Builder
What: Advisory findings FINDING-001 through FINDING-004 and MISSING-001 through MISSING-002 in docs/independent_implementation_plan_review_plan_review_001.md are not auto-accepted; a formal Plan Reviewer review and Builder disposition are pending.
Why it seems needed: The review is explicitly advisory and the user required no implementation until plan review and Builder disposition.
Touches: PLAN and all stories; disposition belongs in atlas-run/handoffs/PLAN/03-builder-disposition.md after 02-plan-review.md.
Resolution: pending — Plan Reviewer has not yet written 02-plan-review.md.
Resolution: RESOLVED (2026-11-30) — `atlas-run/handoffs/PLAN/02-plan-review.md` at `0bd5dadaef0a4ed5d567093dd93ae694f67458d0` contains the independent advisory review, and `atlas-run/handoffs/PLAN/03-builder-disposition.md` adjudicates every finding against `docs/`, the repository, and run constraints. No advisory finding was treated as authority.

Q-002 | DEFERRED | S-4.1 | Builder
What: AC-4.1.1–AC-4.1.4 require live family production telemetry and qualitative feedback at Weeks 2, 4, 6, and 8.
Why it seems needed: The user forbids deployment, production access, and real services/data; therefore no legitimate TARGET_USER/PRODUCTION evidence can be collected in this run. Evidence must not be invented and SPEC-001 must not be altered.
Touches: P4 / S-4.1 and SPEC-001 §15 outcome-evidence instrumentation; needs later workflow handling (human-provided authorized evidence or an approved amendment).
Resolution: pending — actual limitation recorded for later workflow handling; no claim of completion.

Q-003 | DEFERRED | PLAN | Builder
What: No install/test/lint/build/eval scripts exist in the repository yet; all planned commands are `available_now: NO`.
Why it seems needed: SPEC-001 §22/§25 require these checks, and Hermes must capture real command evidence after tooling is established in the first story that needs it.
Touches: atlas-run/tooling.yaml and S-1.1 onward.
Resolution: pending — do not mark any check as run until a receipt exists.

Q-004 | DEFERRED | S-1.3 | Builder
What: Confirm the default Vercel Blob raw-image retention window (30 vs 60 days), parent-configurable in /parent.
Why it seems needed: Carried directly from SPEC-001 §28; SPEC-001 defaults to 30 days and marks it non-blocking.
Touches: S-1.3 (AC-1.3.3) and S-1.6 parent configuration.
Resolution: pending — use the documented 30-day default unless a human amends docs/.

Q-005 | DEFERRED | PLAN | Builder
What: The exact Antigravity provider model ID for the verified endpoint/display name "Gemini 4 Neon (High)" is unavailable, and the Evaluator route "Hermes/OpenRouter/openai/gpt-6-luna-pro" is conditional ("if routed").
Why it seems needed: Judging roles verify model independence using the actual reported provider/display model name; the reported Antigravity judging model is distinct from OpenCode/opencode/big-pickle, so the unavailable exact ID is not a reason to stop. OpenCode provider cost metadata is 0; Antigravity price and free quota are unknown and must never be called free.
Touches: atlas/models.yaml, atlas-run/state.yaml, and every judging-role handoff.
Resolution: pending — do not require confirming an unavailable exact ID before dispatch; verify using the actual reported provider/display model name and preserve model independence.

Q-006 | STOP (rule 3) | PLAN | Plan Reviewer
What is needed: Choose one of two alternatives: (1) restore write/commit access for the Plan Reviewer role and rerun the same Plan Reviewer prompt, or (2) have a human explicitly authorize the coordinator to materialize the exact reviewer-authored response, preserve reviewer provenance, apply state, and commit. Antigravity/Gemini 4 Neon (High) (exact ID unavailable) reported that the independent plan review was completed and that its advisory result was `PLAN REVISION RECOMMENDED`, but it could not write `atlas-run/state.yaml`, persist `atlas-run/handoffs/PLAN/02-plan-review.md`, or commit because `uid=1000(agy)` lacks write access to the root-owned `0755` `atlas-run` paths. The full review response exists only in the coordinator tool output; it was not persisted as a file, and its content is neither reproduced nor modified here.
Everything else done: YES — the review itself was reported complete (advisory result `PLAN REVISION RECOMMENDED`); only persistence/access is missing. No reviewer artifact was committed (start/end role execution commit `a3d3750f85a2300190cbb17925d25176b0d53d02` reflects no reviewer-created commit). Builder disposition and implementation remain prohibited until the complete reviewer-authored output is persisted and a corresponding local commit exists; a coordinator commit after explicit human authorization satisfies that requirement, and no reviewer-created commit is required.
Resume with: paste the prompt in atlas-run/state.yaml (stop.resume_prompt)
Resolution: pending — human must resolve Q-006 by either (1) granting Antigravity write/commit access and rerunning the same Plan Reviewer prompt, or (2) explicitly authorizing the coordinator to materialize the exact reviewer-authored response, preserve reviewer provenance, apply state, and commit. Builder disposition/implementation stays prohibited until complete reviewer-authored output is persisted with a corresponding local commit; under (2) the coordinator commit is acceptable and no reviewer-created commit is required. Coordinator stop record: atlas-run/handoffs/PLAN/02-plan-review-stopped.md.
Resolution: RESOLVED (2026-11-30, Alternative 1) — Human reported: "Cross-container workspace permissions have been permanently fixed." Coordinator verified `/workspace/projects/Misfit-Theory` and `/workspace/projects/misfit-theory` resolve to the same directory inode and that `atlas-run` is mode 2777 (`root:root`, setgid). Final confirmation: Plan Reviewer (`Antigravity/Gemini 4 Neon (High)`, exact provider model ID unavailable) directly wrote this resolution line to `atlas-run/open-questions.md` at start of fresh `PLAN_REVIEW` run (start commit `eaf703aef71de7d665bb105c2197b811b824c655`) and will confirm commit capability when committing `atlas-run/handoffs/PLAN/02-plan-review.md` and `atlas-run/state.yaml`. Resumed from `STOPPED` at `PLAN_REVIEW` with all loop counters unchanged.

Q-007 | DEFERRED | S-1.1 | Builder
What: Confirm the Hermes execution environment provides Node.js, Python >=3.12, Playwright browser binaries, a disposable local PostgreSQL/pglite-style harness, and any package-registry access needed for installs and audits.
Why it seems needed: `tooling.yaml` commands are planned but unrun, and AC-1.1.1 requires migration execution without live Neon; an unavailable harness makes AC-1.1.1 `UNVERIFIED`, not skipped. Offline audit failures are `NEEDS_VERIFICATION`, never a pass.
Touches: `atlas-run/tooling.yaml`, S-1.1 onward, and Hermes evidence capture.
Resolution: Node.js v26.12.1, npm 12.2.2, and Python 3.14.9 (meets >=3.12) verified in the Hermes coordinator environment at 2026-11-30T03:30:14Z (E-0003). Playwright browser binaries, a disposable local PostgreSQL harness, and package-registry access remain pending; verify before S-1.1. No app command or migration is claimed runnable.
Resolution: RESOLVED (2026-11-30T20:58:06Z) — E-0006 verifies the Hermes coordinator runtime, npm/PyPI access, repo-local PGlite setup, and installed/launchable Playwright Chromium. E-0008 records a passing fresh-schema migration/inspection test in PGlite, TypeScript check, and `npm audit --audit-level=high` (0 vulnerabilities). Hermes coordinator is the executor; OpenCode/Antigravity runtime limitations are recorded and no live database or real data was used.

Q-008 | DEFERRED | PLAN | Builder
What: Live model/OCR quality evaluation and Vercel serverless cold-start/topology validation cannot be performed under the no-deployment, no-live-services restriction.
Why it seems needed: SPEC-001 §22 golden sets can verify deterministic guards with synthetic fixtures but cannot establish live prompt quality or real handwriting accuracy; SPEC-001 §5.1/§14 cold-start assumptions need production topology.
Touches: S-1.2, S-1.3, S-1.4, S-3.1, and any later authorized live run.
Resolution: pending — record synthetic/mock boundaries now; never claim live quality or cold-start evidence from local fixtures.

Q-009 | DEFERRED | S-4.1 | Builder
What: SPEC-001 §21 names edits to `product-experience-specification.md` (§8.2, §8.4) in S-4.1 scope, but Atlas forbids roles from editing `docs/`, and P4 production evidence is unavailable here.
Why it seems needed: The P3 → P4 transition must not silently violate the docs immutability safety rail or invent evidence to reach finalization.
Touches: P4 / S-4.1, Q-002, and human/Atlas governance.
Resolution: pending — keep AC-4.1.1–AC-4.1.4 unchanged and uncompleted; require a human-approved amendment/record for any docs update and apply the applicable workflow stop if P4 is reached without authorized evidence.

Q-010 | STOP (rule 4) | S-1.1 | Evaluator
What is needed: An independent Evaluator on a model different from both the Builder (`OpenCode/opencode/big-pickle`) and the Checker (`Antigravity/Gemini 4 Neon (High)`). The routed Evaluator ran on `OpenCode/opencode/big-pickle`, the same model as `state.yaml: models.builder`, so its review cannot be a valid independent adjudication under Atlas kernel rule 6 and stop rule 4.
Why it seems needed: Atlas requires judging roles to run on a different model from the role whose work they judge; the Evaluator role file's Start step 2 mandates a stop when the Evaluator model equals the Builder model.
Touches: S-1.1 evaluation, `atlas-run/state.yaml` `models.evaluator`, and all downstream routing.
Resolution: pending — re-dispatch the S-1.1 Evaluator on an independent model (e.g. the Hermes route `Hermes/OpenRouter/openai/gpt-6-luna-pro`, if available) and use the provisional findings in `atlas-run/handoffs/S-1.1/03-evaluator.md` only as leads, not as an adjudication.
