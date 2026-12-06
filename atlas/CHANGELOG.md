# Change Log — Atlas Guides

## V4 (self-driving, multi-model workflow)

Atlas Guides V4 replaces the orchestrator-driven design of V2.3.x with roles that run themselves.

How the flow runs

- Removed the dependency on a separate orchestration program. Each role now reads what it needs from the repository, does its work, runs its own checks, records evidence, updates `atlas-run/state.yaml`, commits, and writes a handoff that ends in a paste-ready prompt for the next role. The person (or Claude Cowork) only carries that prompt to a new chat on the right model.
- Added the run-file layout (`workflow/control-files.md`, `templates/run/`): state, work plan, tooling, decisions, open questions, append-only evidence, and handoffs, all inside the project repository. Every handoff is a git commit.
- Added the handoff protocol and routing table (`workflow/handoff.md`), the handoff template, and a fixed paste-ready prompt shape.
- Added `workflow/decisions-and-stops.md`: where `docs/` doesn't settle something, a role picks the best option, logs it in `decisions.md`, and continues; work `docs/` doesn't call for is logged as `DEFERRED`, not built. A single six-item stop list is the only reason to check in with the person. Phase-gate pauses are off by default.
- Removed blocking `UNKNOWN` applicability. Roles decide applicability themselves and record why; the Checker treats unclear lenses as applicable and tests them.
- Independence by model: the Plan Reviewer, Checker, Evaluator, and Finalization Reviewer must run on a different model from the role they judge, and stop if they aren't. Judging roles rerun every check they rely on instead of trusting another role's evidence.
- The Builder now writes the work plan and `tooling.yaml` from `docs/` and the repository on the first run. The optional Plan Reviewer role reviews the plan inside the flow, with repository access.
- The UI/UX Designer now designs all UX stories of a phase in one pass at the start of the phase, instead of once per story. A risky gap in a design is marked `BLOCKED` and deferred; it no longer halts the story.
- The Checker runs the phase gate in the same chat after a phase's last story. A failed gate produces a gate-fix story; a second failure for the same phase is a stop.
- Kept from V2.3.5: two Builder/Checker passes per story, Evaluator adjudication, the fixed Resolution Order with NR-1, up to three Resolver loops with fresh-session Evaluator verification, the Evaluator-side evidence-gap stop, the ten verification lenses, test-integrity rules, and one Finalizer remediation.

Package structure

- Merged each role's directive into its role file (`roles/`); removed `directives/`.
- Replaced `harness/` with `workflow/`; moved the non-coding agent guide to `standards/`.
- Replaced `profiles/tooling-profile.template.yaml` with `templates/run/tooling.yaml`; removed the project-contract template (the project specification in `docs/` is the contract).
- Added a `plan_reviewer` slot and independence rules to `models.yaml`.
- Rewrote the regression suite for the new design.

## V2.3.5 (resolution-path hardening and package hygiene)

Resolution path

- Defined an Evaluator-side evidence gap: when the Evaluator's own verification record or evidence is missing or invalid for reasons not attributable to the Resolver, the story becomes `BLOCKED` for human review at any loop and no further Resolver execution is dispatched for that gap. `UNVERIFIED` findings now state whether each gap is Resolver-attributable or Evaluator-side. The evidence-gap fixture was aligned to this rule.
- Evaluator resolution verification now runs in a fresh session whose only inputs are the frozen, versioned Resolution Order, baseline, Resolver handoff, actual diff, and receipts. The checklist cannot be edited between verifications.
- Every Resolution Order checklist now includes NR-1 (no lens failure introduced on the changed surface). The Evaluator re-applies the story's applicable lenses — at minimum Security, Red Team, Regression, Blast Radius, and User Experience when design is required — to the Resolver's changed surface only. Pre-existing defects found this way are recorded separately and do not expand the order.
- Added the canonical Resolver attempt report namespace: `SUBMITTED_FOR_VERIFICATION`, `BLOCKED`. A Resolver `BLOCKED` report is an explicit stop condition.
- Replaced "unblock" wording for a resolved story with the explicit transition to `STORY_VERIFIED` (the story is not `BLOCKED` during resolution).

Templates and documents

- Repaired `templates/implementation-plan-review.template.md`, which had been overwritten with editor-escaped Markdown, HTML entities, and leftover `[cite: N]` markers. Repositioned it as the compact quick-audit variant, with the extended template as the default; aligned it on Builder ownership of disposition and the final plan and an explicit reviewer stop after Section 5.
- Removed the Checker role's duplicated "Standard verification" mode and stale Resolver references left over from V2.3.4.
- Aligned the Lens Applicability record in `standards/verification-lenses.md` with the canonical `UNKNOWN | APPLICABLE | NOT_APPLICABLE` enum.
- Clarified that design preflight is the workflow state `DESIGN_PREFLIGHT`, not a story dispatch status.
- Renamed `standards/agentic-architecture-standards.txt` to `.md` so all standards share one format.

Packaging and validation

- Removed the shipped `tests/__pycache__/` directory.
- Added ten static regression checks (32 total), including a package-wide scan for editor/citation artifacts and control characters, a check that no compiled artifacts are shipped, and checks for each change above.

## V2.3.4 (Evaluator/Resolver workflow correction)

- Replaced the post-Resolver Checker verification and separate Evaluator review with direct Evaluator verification of the Resolver's actual implementation against a fixed acceptance checklist.
- Defined the Evaluator as adjudicator, checklist owner, verifier, and authority for unblocking progression to the next story.
- Defined the Resolver as a strict, fixed-scope correction role: no added features, unrelated refactors, scope expansion, or self-certification.
- Added a hard limit of three Resolver executions total, counting the initial execution as Loop 1; each execution is followed by Evaluator verification.
- Limited retry orders to checklist items the Evaluator explicitly marked unmet or unverified. After Loop 3, remaining failures or evidence gaps stay blocked for human review.
- Prohibited mandatory Checker reapproval, automatic Builder/Checker restarts, and a fourth Resolver loop.
- Updated state machine, canonical contracts, role definitions, directives, harness documentation, release README, fixture, and regression tests.
- Retained project-agnostic boundaries and documented that static tests validate contracts, not an external runtime implementation.

## V2.3.3 (targeted consistency maintenance release)

- Made `harness/canonical-contracts.md` the single numbered authority hierarchy; the Kernel now explicitly defers to it instead of maintaining a competing list.
- Clarified blocked resolution recovery, including human authorization, a new baseline, fresh affected evidence, traceability, and the distinction between amending the same story and explicitly authorizing a new work item.
- Named `DESIGN_PREFLIGHT` and its legal entry/outcome paths explicitly in the state-machine diagram.
- Clarified that the outside implementation-plan reviewer completes advisory review sections only; the coding agent/Builder owns disposition and the final plan.
- Added targeted static regression checks for authority alignment, state-transition vocabulary, blocked recovery, external review boundaries, and release artifact claims.
- Corrected the validation report to describe the Markdown-only extended templates; no Word-template copies are included in this release.
- Updated release metadata and validated the packaged contents. This remains a governance/documentation package and does not include an orchestration runtime.

## V2.3.2 (reliability and contract-consistency release)

- Added a canonical cross-cutting contract for authority, state/status namespaces, applicability, result enums, evidence actors, scope escalation, recovery, and external specification inputs.
- Renamed workflow-level `READY` to `WORKFLOW_READY` and story dispatch status to `READY_FOR_DISPATCH` to avoid overloaded state names.
- Separated lens applicability from result; `NOT_EVALUATED` is the only result for a lens explicitly marked `NOT_APPLICABLE`.
- Made tooling applicability default to `UNKNOWN`; missing configuration for a required check blocks readiness.
- Defined evidence freshness/invalidation rules and canonical runtime receipt actors.
- Clarified Resolver test-change authorization and prohibited test weakening; made scope expansion require a human-approved amendment.
- Moved Finalization Coordinator instructions from `roles/` to a harness protocol; it is not an agent role or model assignment.
- Reconciled the synthetic-engineering exception so Atlas approval scope is explicit and does not use `AMENDED` as a custom Atlas status.
- Added static cross-file consistency and regression tests plus a generalized missing-resolution-evidence fixture.

## V2.3.1 (patch to V2.3.0)

UI/UX

- Added the UI/UX Designer to the kernel's role separation.
- Added `directives/ui-ux-designer-directive.md` and `harness/design-preflight.md` (dispatch packet, handoff validation checklist, outcomes, one bounded correction cycle, handoff version control, divergence handling).
- Restored in the Designer role: when-to-engage criteria, responsibilities, design-system alignment, proportionality, visual-artifact guidance, restricted-data rule, and the 13-item Design Quality Gate. Added the same alignment section and gate to the design-handoff template, plus a handoff version field.
- Restored the Checker's UX verification (handoff AC mapping tested against actual behavior; accessibility, responsive, focus, keyboard; `UNVERIFIED` when tooling is unavailable) that V2.3.0 had dropped.
- Added Lens 10 — User Experience to the canonical registry (nine → ten) with a strict N/A rule.
- Added design-handoff version recording and mismatch rejection; added `Design Status` and `Design Handoff Version` to the work-plan story template and UX fields to the extended specification template.

Resolution

- Added Checker Resolution Verification between the Resolver and the Evaluator's Resolution Review, so lenses (adversarial, security, regression, blast radius, UX) are re-applied to Resolver changes. It is verification only; a non-`VERIFIED` result routes to human review and never returns to the Builder or Resolver.
- Updated kernel, state machine, resolution harness, engineering harness, Checker harness, Evaluator role/directive, and README to match.

Restorations from V2.2

- Checker role and directive: finding format, required actions stated as outcomes, `REJECTED` as harness-only, bypass test, survival standard, completion gate.
- Builder role and directive: six-section handoff, completion gate, convention-proposal rule, UX divergence rule.
- Finalizer and Finalization Reviewer directives: full sequences, report template, completion gate, genericized to harness-supplied paths.
- Full-length project specification, product experience specification, and implementation plan review templates, under `templates/extended/` (markdown only; the .docx copies were not restored).

Fixes

- Work-plan template status list now matches the state machine (previously omitted `BUILDING_1/2`, `EVALUATION`, `RESOLVING`, `RESOLUTION_REVIEW`).

## V2.3.0 (replacement of V2.2.1)

- Removed the concrete project contract, project build plan, project status, project evidence IDs, project-specific source paths, deployment targets, domain restrictions, and hardcoded command profile.
- Replaced them with neutral project-contract, work-plan, design-handoff, product-discovery, and plan-review templates.
- Made model/provider configuration a blank assignment template; removed the hardcoded reviewer model.
- Made the workflow state machine explicit about design preflight, two Builder/Checker passes, one Resolver pass, human-review routes, finalizer readiness, and one remediation cycle.
- Strengthened the evidence contract with immutable per-attempt receipts, stale evidence handling, and no receipt reuse on retries.
- Aligned Builder, Checker, Evaluator, Resolver, UI/UX Designer, Finalizer, Reviewer, directives, harnesses, and status vocabularies.
- Removed duplicate finalizer-harness material and replaced fixed project artifact paths with harness-supplied paths.
- Removed the corrupted control character found in the source project plan by removing that project plan and replacing it with a clean generic template.
- Replaced binary project/spec templates with inspectable Markdown templates.
