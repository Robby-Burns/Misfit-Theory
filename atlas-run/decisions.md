# Decisions

Choices a role made where `docs/` did not settle the question. Append only; never edit an entry. Format and rules: `atlas/workflow/decisions-and-stops.md`.

<!-- D-001 | S-01 | Builder | 2026-01-01
Question:
Chosen:
Why:
Alternatives:
Reversible: YES | NO -->

D-001 | PLAN | Builder | 2026-11-30
Question: The supplied SPEC-001 front matter, §29, and §31 name PEX-001 v2.0, but the approved PEX file in docs/ is version 3.0.
Chosen: Treat the actual approved PEX v3.0 file as the authority for user-facing intent and SPEC-001 v0.2 as the authority for implementation detail; do not edit either document.
Why: docs/ contains one approved PEX (v3.0, approved 2026-11-25); atlas/workflow/contracts.md §3 gives the PEX authority over user-facing intent and the project specification over implementation detail. The version-label conflict is logged rather than silently "fixed".
Alternatives: Assume PEX v2.0 from SPEC-001 and ignore the supplied v3.0 file; rejected because no v2.0 file is present.
Reversible: YES

D-002 | PLAN | Builder | 2026-11-30
Question: The advisory implementation-plan review contains findings not yet adjudicated against the repository and approved spec.
Chosen: Copy all four phases and thirteen stories verbatim in scope from SPEC-001 §20–§21; do not auto-accept any advisory finding; hand off to the Plan Reviewer with plan_review ON and reserve Builder disposition for after the review.
Why: The review document's own banner says findings are not authoritative and the Builder owns the final plan; the user explicitly required advisory-only treatment and no implementation before plan review and Builder disposition.
Alternatives: Apply FINDING-001 through MISSING-002 now; rejected because that would pre-empt the required review/disposition sequence.
Reversible: YES

D-003 | PLAN | Builder | 2026-11-30
Question: The repository defines no executable test/lint/build commands.
Chosen: Record planned commands derived from SPEC-001 §25 with `available_now: NO` and `introduced_in` story IDs; no command is claimed as run.
Why: pyproject.toml has only project metadata, and there is no package.json, Makefile, CI workflow, README, or source tree. Builder role §Planning step 3 says to decide future commands for the documented stack when they do not exist yet.
Alternatives: Mark all checks NOT_APPLICABLE; rejected because SPEC-001 §22/§25 require them. Claim existing commands; rejected as false.
Reversible: YES

D-004 | PLAN | Builder | 2026-11-30
Question: Atlas requires a commit and command evidence for every handoff, but this OpenCode shell lacks Git/Node/Python.
Chosen: Write planning files without committing or running checks; record start/end commits as unavailable/pending and direct the Hermes coordinator to commit and capture command evidence.
Why: The user's run instruction explicitly states the shell limitation and assigns commit/evidence capture to Hermes. No command output or SHA is fabricated.
Alternatives: Probe Git/Node/Python or invent SHAs/evidence; rejected by the user instruction and evidence contract.
Reversible: YES

D-005 | PLAN | Builder | 2026-11-30
Question: SPEC-001 §20 Phase 4 / §29 authorize product-pilot production evaluation, but the user forbids deployment, production access, and real services/data.
Chosen: Preserve Story 4.1 and its acceptance criteria unchanged; mark production outcome evaluation as unable to complete in this run and log the limitation as Q-002 for later workflow handling.
Why: The current user instruction governs this run; no evidence is invented, no spec text is altered, and no unauthorized production action is taken.
Alternatives: Delete or weaken AC-4.1.1–AC-4.1.4; rejected because acceptance criteria may not be changed. Attempt production telemetry collection; rejected by user.
Reversible: YES

D-006 | PLAN | Builder | 2026-11-30
Question: Model assignments, conditional evaluator routing, and provider cost metadata are not covered by the project documents.
Chosen: Record exact assignment strings and cost metadata in atlas/models.yaml and atlas-run/state.yaml; OpenCode cost metadata is 0; Antigravity price and free quota are unknown and Antigravity is never called free.
Why: The user supplied exact assignments and metadata rules; atlas/models.yaml is the only Atlas package file this run may edit.
Alternatives: Infer pricing or call Antigravity free; rejected as unsupported. Leave evaluator routing unconditional; rejected because the user specified "if routed".
Reversible: YES

D-007 | PLAN | Builder | 2026-11-30
Question: The work-plan template suggests IDs like S-01, while the approved spec names stories 1.1 through 4.1.
Chosen: Use S-1.1 through S-4.1 so each plan ID maps directly to SPEC-001 §21 without renumbering.
Why: Traceability to the approved spec is stronger than template example formatting; story identity is preserved exactly.
Alternatives: Map to S-01 through S-13; rejected because it would add an unnecessary translation layer.
Reversible: YES

D-008 | PLAN | Builder | 2026-11-30
Question: Where to record non-blocking planning constraints and deferred items discovered before implementation.
Chosen: Use open-questions.md with DEFERRED entries Q-001 through Q-005; do not stop the flow.
Why: atlas/workflow/decisions-and-stops.md says ambiguity, missing tooling, and out-of-scope items are decided/deferred, not stops. The one production limitation is explicitly for later workflow handling per the user.
Alternatives: Set position STOPPED; rejected because no listed stop condition blocks planning or plan review.
Reversible: YES

D-009 | PLAN | Builder | 2026-11-30
Question: A coordinator-provided source-mount Atlas package test run reported 31 passes and 1 failure, while the actual scratch-copy rerun reported 32 passes and 0 failures.
Chosen: Record the source-mount discrepancy as a basename mismatch: the failing test expects the Atlas package root basename `Atlas-Guides-V4`, but the source mount had a different basename. The actual Hermes rerun in the scratch copy `/opt/data/cache/scratch/atlas-validation/Atlas-Guides-V4` passed 32/32 and is recorded as E-0001.
Why: The user supplied both observations. No upstream guide or test was modified; the passing scratch-copy rerun, not the misnamed source-mount run, is the evidence attached to committed planning/package state `dedbcfd39618ef6a8bc2e896330323c8d38a87a0`.
Alternatives: Change the upstream assertion, rename the source mount, or treat the source-mount failure as a product defect; all rejected because no upstream guide/test may be modified and the scratch copy already has the expected root basename.
Reversible: YES

D-010 | PLAN | Builder | 2026-11-30
Question: Repository git author identity was unset when Hermes committed the planning/package work.
Chosen: Hermes used the per-command identity `Hermes Agent <hermes@localhost>` for the commit; the prior human commit author's identity was not reused.
Why: The user directed this to avoid impersonating the prior human author, and no repository or global git configuration was changed for this run.
Alternatives: Reuse the previous commit author identity; rejected as impersonation. Set a persistent repository/global identity; rejected as unnecessary for a narrow one-command commit.
Reversible: YES

D-011 | PLAN | Builder | 2026-11-30
Question: The greenfield `Scope (in / out)` lists in SPEC-001 §21 do not name manifests, test configs, route shells, or eval JSON files, yet §22/§25 require executable tests, lint, build, and audits.
Chosen: Treat those items as supporting verification/bootstrap infrastructure in the work plan: S-1.1 owns Node/TypeScript/Next.js bootstrap, import-boundary lint, migration harness, minimal local shell, and shared logger; S-1.2 owns Python `[dev]` dependencies and verifier test config; each story owns failing-test-first tests for its own ACs; golden sets are assigned to S-1.3, S-1.4, and S-2.2/S-3.1 with phase-scoped eval commands. SPEC-001 §21 scope lines and AC text are unchanged.
Why: SPEC-001 §16/§17/§22/§23/§25 explicitly require the behavior and checks; `atlas/roles/builder.md` Planning step 3 directs the Builder to decide commands not yet present. The work plan may organize verification without adding product scope (`atlas/workflow/contracts.md` Authority item 4).
Alternatives: Keep literal scope and let S-1.1 checks fail; rejected as a guaranteed Checker dispute. Create new product stories or change ACs; rejected as unapproved scope.
Reversible: YES

D-012 | PLAN | Builder | 2026-11-30
Question: AC-1.4.3 requires a four-preset DOM test before S-1.6 delivers presets, and the review's dependency recommendations reversed several arrows.
Chosen: Stage AC-1.4.3 verification: S-1.4 proves base workspace purity with test-only preset fixtures and does not implement production preset tokens, while S-1.6 and P1-GATE run the real full four-preset matrix. Define a typed `TransferCheckValidator` contract in S-1.4 for S-1.5 to implement. Add planning-only verification sequencing: S-2.2 consumes S-1.4/S-1.5; S-3.2 consumes S-1.3/S-2.1; S-3.3 E2E covers S-1.3, S-1.4, S-2.1, S-2.2, S-3.2, and S-1.6. Do not reverse the directions in SPEC-001 §21 or change any AC text.
Why: SPEC-001 §21 makes S-1.4 → S-1.5 → S-1.6, S-2.2 depend on S-1.2/S-1.5, S-3.2 on S-1.5/S-2.2, and S-3.3 on S-1.6/S-3.1. The reviewer's recommendation that S-1.4 depend on S-2.2, S-1.3/S-2.1 on S-3.2, and S-3.2 on S-3.3 is rejected as inverted; the underlying coverage concern is accepted as sequencing metadata.
Alternatives: Implement production preset tokens or move preset implementation into S-1.4; rejected as scope transfer. Adopt the reversed dependency arrows; rejected as contradicted by SPEC-001 §21.
Reversible: YES

D-013 | PLAN | Builder | 2026-11-30
Question: The Day-1 schema plan named ten longitudinal tables but omitted relational anchors and the canonical concept graph.
Chosen: In S-1.1 include `families`, `child_profiles`, `sessions`, `concepts`, `concept_prerequisites`, `homework_sessions`, `homework_items`, `spaced_repetition_schedule`, `audit_logs`, `telemetry_events`, and `family_coop_expeditions` alongside the ten tables in AC-1.1.1, with §23 indexes. Add a deterministic K–12 concept/prerequisite seed and canonical alias lookup; S-1.5 resolves extracted labels to `concept_id` without adding an AI matching service.
Why: SPEC-001 §3/§9/§12/§13/§15/§23 require those records and indexes, and PEX-001 §9.3 explicitly says to seed the canonical K–12 taxonomy on Day 1 to prevent fragmented concept strings.
Alternatives: Add tables in later reactive migrations; rejected as contrary to full Day-1 architecture (SPEC-001 §4.1/§17). Use fuzzy/embedding matching; rejected as unrequested scope.
Reversible: YES

D-014 | PLAN | Builder | 2026-11-30
Question: Several explicit `docs/` requirements had no story AC or design input: XD-007/brand boards, grade promotion and profile CRUD, COPPA export/delete, Quick Practice/fallback bank, and §15 telemetry.
Chosen: Assign them without changing ACs or adding stories: XD-007 and both brand PNGs to P1-DESIGN with positive framing in S-1.6; profile management, grade promotion, retention config, and export/delete repository support to S-1.1 with `/parent` UI in S-1.6; Quick Practice entry support to S-2.1 with minimal P1 deterministic fallback references in S-1.4 and the validated bank in S-2.2; structured log fields and eleven product events to the story that produces each event, with phase-gate checks; `child_id` is hashed/scoped as SPEC-001 §15 states, and logs must not contain raw PII, tokens, raw worksheet images, or learning content. S-4.1 retains blocked production evidence only.
Why: PEX-001 §1.4/§6.3 `XD-007`, SPEC-001 §3/§8 `FR-001`/`FR-007`, §10, §13, §15, §22, and §26 require these behaviors/signals. SPEC-001 §15 requires hashed/scoped `child_id` and privacy-limiting log content. The work plan may trace them to existing stories without editing approved documents.
Alternatives: Ignore unmapped items until gate; rejected as a predictable gate failure. Add new product stories or ACs; rejected as unapproved scope.
Reversible: YES

D-015 | PLAN | Builder | 2026-11-30
Question: No live services, production data, or deployment are allowed, but §16/§17/§22 require testable Blob, Postgres, AI, and audit behavior under strict TDD.
Chosen: Add `src/lib/storage/*` as a work-plan infrastructure boundary with env-selected local signed-URL/TTL and Vercel Blob adapters, enforce it with import lint like `src/lib/ai/*` and `src/lib/db/*`, require a disposable local Postgres harness before migration evidence, define synthetic/mock golden-set boundaries, treat offline audit failures as NEEDS_VERIFICATION, and keep Hermes as the TDD evidence runner.
Why: SPEC-001 §16/§17/§22/§25 require integrations and portability; the user's no-live-services restriction makes local adapters and honest verification boundaries necessary. D-004 records the shell limitation and Q-007 records runtime verification.
Alternatives: Call live providers from tests; rejected by user restriction. Mark audits passed without network receipts; rejected by evidence rules.
Reversible: YES

D-016 | PLAN | Builder | 2026-11-30
Question: INV-002/INV-004/INV-007 and §13/§14 leave implementation mechanisms open for answer leakage, shared-device cache bleed, parent elevation, and SymPy compute abuse.
Chosen: Plan deterministic equivalent-form answer-leak checks plus guiding-question-only protected-state schemas in S-1.4; `child_id`-namespaced client caches/queues with `403` replay validation in S-1.1/S-1.4; distinct server-issued `Parent_Admin` elevation in S-1.1/S-1.6; bounded input length, AST depth/exponent limits, hard timeout/worker isolation, and env-configured internal token (planning header `X-Verifier-Token`) in S-1.2.
Why: SPEC-001 §6/§9/§10/§12/§13/§14 and PEX-001 §2.3 make these guardrails non-negotiable. The chosen mechanisms are support for existing criteria, not new product features.
Alternatives: Exact-substring leak checks or client-only parent toggle; rejected as bypassable. Unauthenticated verifier endpoint; rejected by §13 internal service token requirement.
Reversible: YES

D-017 | PLAN | Builder | 2026-11-30
Question: Async OCR can hang in `OCR_PENDING`, and §14 latency fields were not tied to story evidence.
Chosen: In S-1.3 add status polling, durable OCR transitions, stale-job recovery to `OCR_MANUAL_FALLBACK`, server-side magic-byte/10MB checks, and `ocr_job_duration_ms` telemetry; in S-1.2 benchmark local warm SymPy latency; in S-1.4 assert `tutor_ttft_ms` with mocks. Live Vercel cold-start/topology validation is deferred to Q-008.
Why: SPEC-001 §10/§14 and PEX-001 §5 require recovery and latency instrumentation, while the no-deployment restriction forbids live hosting benchmarks.
Alternatives: Inline synchronous OCR and no stale sweep; rejected as a hang risk. Claim live latency from mocks; rejected as false evidence.
Reversible: YES

D-018 | PLAN | Builder | 2026-11-30
Question: Dormant Phase 2/3 schema fields and concurrent Coin mutations could break Phase 1 inserts or race past caps.
Chosen: Require nullable/safely defaulted dormant columns and failing-test-first Phase 1 insert tests in S-1.1; require transactional/row-locked or equivalently serialized cap/debit/credit logic, `CHECK (coins_balance >= 0)`, and `UNIQUE (family_id, child_id, idempotency_key)` in S-1.1/S-2.3 with local concurrency tests.
Why: SPEC-001 §20 mandates full Day-1 schema, §9 `INV-008` and §21 `AC-2.3.1` mandate bounded idempotent economy, and §10 requires atomic rollback.
Alternatives: Application-only caps; rejected as race-prone. NOT NULL dormant columns; rejected as a preventable Phase 1 insert failure.
Reversible: YES

D-019 | PLAN | Builder | 2026-11-30
Question: SPEC-001 §8 `FR-004` names `requires_rubric_or_parent_check`, while §7, §11, and AC-1.2.2 name `unverified_manual_review` for unsupported math types.
Chosen: Standardize the runtime status string as `unverified_manual_review` and map display copy to rubric/parent review without editing `docs/`.
Why: AC-1.2.2 is an authoritative acceptance criterion and §7/§11 agree; contracts.md gives the specification authority over implementation detail and forbids roles from editing `docs/`.
Alternatives: Return the §8 string; rejected because it would fail AC-1.2.2. Change SPEC text; prohibited.
Reversible: YES

D-020 | PLAN | Builder | 2026-11-30
Question: SPEC-001 §21 S-4.1 scope names edits to `product-experience-specification.md` (§8.2, §8.4), but Atlas forbids roles from editing `docs/`, and production evidence is unavailable in this run.
Chosen: Preserve S-4.1 and AC-4.1.1–AC-4.1.4 unchanged; do not edit `docs/`; do not claim P4 evidence; log Q-002 (production evidence) and Q-009 (docs/governance conflict). If P4 execution is reached without authorized evidence/amendment, apply the applicable workflow stop rather than weakening criteria.
Why: `atlas/kernel.md` safety rails and `atlas/workflow/contracts.md` outrank the work plan; the user forbids deployment, production access, and real data.
Alternatives: Fabricate or extrapolate telemetry; rejected. Edit PEX during implementation; prohibited. Delete S-4.1; rejected as spec tampering.
Reversible: YES

D-021 | P1-DESIGN | UI/UX Designer | 2026-11-30
Question: The approved Misfit Theory brand board (`docs/Misfit Theory Gritty Brand Identity Board.png`) defines Riot Red `#D72626`, Punk Cream `#F4E9DB`, and Ink Black `#0B0B0B`, but `#D72626` measures `4.18:1` on `#F4E9DB` and `3.93:1` on `#0B0B0B`, below the WCAG 2.1 AA `4.5:1` normal-text minimum mandated by SPEC-001 §23 and AC-1.6.1.
Chosen: Preserve exact `#D72626` as `--brand-decorative-red` strictly for graphic motifs (crown, underline brush, bolt) and large display text (`>= 24px` or `>= 18.67px` bold, where `>= 3.0:1` holds), and pair it with AA-verified interactive red tokens: Deep Riot Red `#B91C1C` on light surfaces (`5.40:1` on `#F4E9DB`, `6.47:1` with `#FFFFFF` button label) and Bright Riot Red `#FF5A5A` / `#F25757` on dark surfaces (`6.43:1` on `#0B0B0B`, `5.40:1` on `#161618`), enforced dynamically by the S-1.6 contrast guard.
Why: Reconciles the approved visual brand boards (`XD-007`) with SPEC-001 §23 and AC-1.6.1 WCAG 2.1 AA contrast without abandoning the brand's visual identity.
Alternatives: Use raw `#D72626` for body text and fail WCAG AA; rejected as a direct violation of SPEC-001 §23. Drop red from the UI; rejected as contrary to the approved brand boards.
Reversible: YES

D-022 | P1-DESIGN | UI/UX Designer | 2026-11-30
Question: How to apply the gritty punk-collage visual energy of `docs/Misfit Theory Punk Collage.png` and `docs/Misfit Theory Gritty Brand Identity Board.png` across K–10th grade without violating Workspace Purity (`INV-006` / `XD-002`) or alienating younger learners (`XD-007`).
Chosen: Restrict brand motifs (`Crown`, `Energy Bolt`, `Build X`, `Forward >>>`, `Explore Ring`) and optional subtle paper-grain/collage headers strictly to the Engagement Layer (off by default in `Explorer` and toggleable to `Clean` in Layer 4), completely unmount Engagement Layer elements from the DOM while `data-workspace-state="ACTIVE_SOLVING"`, and calibrate all onboarding/preset copy around positive curiosity and independent inquiry (`QUESTION / EXPLORE / BUILD / LEARN`) with zero negative or "out of place" language.
Why: Satisfies PEX-001 v3.0 `XD-002` (Cognitive Load Theory separation), `XD-007` (positive Misfit framing for younger children), and SPEC-001 `INV-006` / `AC-1.4.3`.
Alternatives: Apply gritty textures globally across all screens including active solving; rejected as a violation of `INV-006` and `AC-1.4.3`. Strip brand identity completely for younger presets; rejected because `XD-007` anchors the whole family under one positive movement.
Reversible: YES

D-023 | P1-DESIGN | UI/UX Designer | 2026-11-30
Question: S-1.3 and S-1.4 are built before S-1.6 delivers the production 4-preset stylesheets, and both S-1.3 and S-1.4 require touch/keyboard entry of mathematical symbols.
Chosen: Define one unified Phase 1 semantic CSS custom property contract (`--bg-canvas`, `--bg-surface`, `--text-primary`, `--accent-primary`, `--status-*`, `--touch-target-min`, `--motion-duration`, etc.) used by S-1.3 and S-1.4 with safe AA base fallback values (and test-only preset fixture attributes in S-1.4 per D-012) until S-1.6 mounts the 4 production preset token sheets; share a single `MathSymbolKeypad` subcomponent between S-1.3 inline OCR editing and S-1.4 workspace answer entry.
Why: Prevents CSS rework when S-1.6 activates presets, keeps S-1.4 within D-012 boundaries, and gives K–10 touch/tablet users consistent math-symbol entry across homework confirmation and solving.
Alternatives: Hardcode separate styles in S-1.3/S-1.4 and refactor in S-1.6; rejected as unnecessary churn and contrast drift risk.
Reversible: YES

D-024 | P1-DESIGN | UI/UX Designer | 2026-11-30
Question: How `/parent` should handle multi-child visibility and `Parent_Admin` elevation UX without risking sibling comparison or client-only bypasses.
Chosen: Design `/parent` around a single-child tab selector (viewing one learner at a time, never side-by-side sibling comparison tables or comparative charts) gated behind a calm server-verified Parent PIN elevation flow (`POST /api/auth/parent-elevate`) that issues a distinct server-signed `Parent_Admin` session while keeping `/api/parent/*` strictly `403` for `Child_Learner` sessions.
Why: Directly enforces SPEC-001 `AC-1.6.2`, `INV-007`, `NG-03`, §13 security requirements, and Builder disposition D-016.
Alternatives: Show all four siblings in one overview grid; rejected as inviting sibling comparison and violating `XD-005`/`NG-03`. Use a client-side "Parent Mode" switch; rejected by D-016 and `AC-1.6.2` boundary conditions.
Reversible: YES

D-025 | P1-DESIGN | UI/UX Designer | 2026-11-30
Question: SPEC-001 `FR-002` Layer 6 includes Input Modality (`touch`, `keyboard`, `voice STT/TTS`), while active voice STT/TTS implementation is scoped to Phase 3 Story 3.3.
Chosen: Include Layer 6 Input Modality preference selection (`Keyboard`, `Touch & Math Keypad`, `Voice-Ready`) in S-1.6 so the 6-layer schema and UI are complete on Day 1 without locking out keyboard or touch, displaying an honest inline note on `Voice-Ready` that voice controls activate in a future update (S-3.3).
Why: Preserves full 6-layer personalization architecture from Day 1 (`FR-002` / `XD-001`) while keeping S-1.6 honest about Phase 1 scope and never claiming unbuilt S-3.3 voice capabilities.
Alternatives: Omit Layer 6 from S-1.6; rejected as incomplete against `FR-002` 6-layer architecture. Render a broken microphone button; rejected as a poor UX failure.
Reversible: YES
