# Atlas Project Specification

| Field                                | Value                                      |
| :----------------------------------- | :----------------------------------------- |
| **Status**                           | APPROVED                                   |
| **Template version**                 | 0.3.1                                      |
| **Document version**                 | 0.2                                        |
| **Project**                          | Longitudinal K–12 Family Learning Platform |
| **Owner**                            | Parent / Product Owner                     |
| **Approved by**                      | Parent / Product Owner                     |
| **Approved at**                      | 2026-11-25                                 |
| **PEX ID**                           | PEX-001                                    |
| **Product Experience Specification** | `product-experience-specification.md`      |
| **PEX version**                      | 2.0                                        |
| **PEX gate**                         | PROCEED (2026-11-25)                       |

---

> This document defines what must be true for the project to be considered correct. It does not define which model, IDE, agent runtime, or implementation technique must be used.
>
> **Done is not validated.** This contract defines when the system is built correctly. Whether the product beliefs behind it turn out to be true is tracked in the Product Experience Specification (PEX) and evaluated through §15 Outcome Evidence Requirements and the Outcome Evaluation phase (§20).

---

## 1. Project Overview

### 1.1 Name

Longitudinal K–12 Family Learning Platform (Modular Monolith)

### 1.2 Objective

Build a unified, longitudinally persistent K–12 learning platform for a household of four children (Kindergarten, 4th, 6th, and 10th grade) and one parent administrator—combining deterministic math verification (`SymPy`), element-level confidence-gated homework OCR, state-machine Socratic tutoring, AI Protégé teaching, adaptive spaced repetition, 6 modular game engines, optional multi-subject story campaigns, and 6-layer UI personalization.

### 1.3 Problem

- **Source:** Product Experience Specification `PEX-001`, v2.0
- **Problem Hypothesis:** `PH-001`
- **Evidence state (as of approval):** `UNTESTED`

Generic ed-tech products and unguarded AI chatbots fail to serve siblings across wide developmental spans (K–10th grade) because they enforce rigid/juvenile interfaces, dump direct answers rather than scaffolding reasoning, rely on LLMs for mathematical truth, introduce distracting clutter or sibling comparisons, and fail to track longitudinal misconceptions and conceptual transfer (`PEX-001` §2.1, unvalidated hypothesis `PH-001`).

### 1.4 Desired Outcome

Deliver a fully architected modular monolith on Next.js (Vercel), Neon (Postgres), Vercel Blob, and Python (`SymPy`) with staged capability activation (Stages 1–3) where:

- Mathematical verification is deterministic and typed (never LLM-only or `eval()`-based).
- Ambiguous OCR/handwriting elements are blocked per-problem until confirmed by the child.
- Tutoring behavior is governed by an explicit deterministic state machine (`Independent Attempt` $\rightarrow$ `Hints 1–3` $\rightarrow$ `Parallel Worked Example` $\rightarrow$ `Return` $\rightarrow$ `Transfer Check`).
- Assignment Completion, Activity Performance, and Concept Mastery are tracked as distinct, auditable records.
- Each child's data is strictly isolated server-side while their UI evolves seamlessly across four customizable presets (_Explorer_, _Adventurer_, _Challenger_, _Studio_).

---

## 2. Glossary

| Term                   | Definition                                                                                                                                                                                                     |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PEX**                | Product Experience Specification (`PEX-001` v2.0): the human/product reasoning layer preceding this technical contract.                                                                                        |
| **Core Operating Law** | _AI proposes. Deterministic systems validate. The learning engine decides. The child learns. The system records evidence._                                                                                     |
| **Learning Workspace** | The distraction-free active problem-solving interface containing only the problem, relevant instructional visuals, work area, focused hints, and feedback.                                                     |
| **Engagement Layer**   | The motivational wrapper outside active solving: campaign maps, story beats, Trophy Room, avatar/companion, and post-problem celebrations.                                                                     |
| **Transfer Check**     | A structurally distinct problem testing the same target concept independently (varying surface context, representation, or structure—not merely swapping digits) required before `mastered` status is granted. |
| **Evidence Gate**      | A decision point where evidence determines whether to proceed, revise, defer, or stop.                                                                                                                         |
| **Outcome Evaluation** | Post-implementation review of production evidence against `PEX-001` outcome bars (§20 Phase 4).                                                                                                                |

---

## 3. Users / Actors

| Actor                    | Role                                   | Needs / Responsibilities                                                                                                                                  | Access Level                                                                                               | PEX reference                                        |
| :----------------------- | :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **Parent_Admin**         | Family owner & learning supporter      | Creates/manages child profiles, configures image retention, views supportive concept heatmaps & daily "Dinner Table" prompts, exports/deletes child data. | `Admin` (Family-wide configuration & supportive summaries; no behavioral surveillance)                     | `PEX-001` §4.4 (`Parent / Administrator`)            |
| **Child_Learner**        | K–12 student (`K`, `4`, `6`, `10`+)    | Uploads/confirms homework, practices via Quick/Mastery/Campaign modes, interacts with Socratic/Protégé tutors, customizes UI/theme, spends Coins.         | `Read/Write` (Strictly isolated to own `child_id`; zero access to sibling records)                         | `PEX-001` §4.4 (`Child Learner`)                     |
| **Verification_Service** | Deterministic math & problem validator | Executes typed Python `SymPy` and rule-based checks without `eval()`.                                                                                     | `System_Internal` (`Read/Write` verification outcomes)                                                     | `PEX-001` §4.4 (`Deterministic Verification Engine`) |
| **AI_Orchestrator**      | Model-agnostic AI proposal adapter     | Runs OCR extraction, Socratic dialogue generation, Protégé questioning, and structured game/story drafting.                                               | `System_Internal` (Proposes validated structured outputs only; cannot mutate authoritative mastery states) | `PEX-001` §4.4 (`AI Orchestration Layer`)            |

---

## 4. Scope

### 4.1 In Scope

- **Full Day-1 Core Architecture (Neon Postgres schema, Auth/Isolation, Typed Verifiers, CSS Token System, Model Adapters)** with **Staged Capability Activation**:
  - **Stage 1 (Core Foundation):** Family auth & strict row-level child isolation; 4 developmental UI presets + 6-layer customization; async homework image ingestion with element-level OCR confidence gate; typed Python `SymPy` math verifier; deterministic Socratic Tutor State Machine; Central Mastery & Misconception Engine; supportive Parent Dashboard (`/parent`).
  - **Stage 2 (Practice & Progression):** Adaptive Spaced Repetition scheduler; first 3 modular React game engines (_Step-by-Step Builder_, _Spot the Bug_, _Concept Matcher_); bounded Points & Coins economy + permanent Trophy Room.
  - **Stage 3 (Full Ecosystem):** Remaining 3 game engines (_Boss Battle_, _Fill-in-the-Blank Cloze_, _Speed Blitz_); AI Protégé Mode ("Teach the AI"); Custom Multi-Subject Story Campaigns + Passive Family Co-Op; multi-modal voice STT/TTS support.

### 4.2 Out of Scope

- Multi-tenant SaaS billing, school district LMS integrations (e.g., Clever/Canvas), or public social features outside the single family account.
- Premature microservice fragmentation (deployed as a modular monolith with isolated Python verification).

### 4.3 Explicit Non-Goals

- **NG-01:** LLM-only mathematical grading or equation solving.
- **NG-02:** Tutoring from unconfirmed `medium`/`low` confidence OCR or conflicting math extractions.
- **NG-03:** Sibling leaderboards, cross-child performance rankings, public weakness indicators, or "Call for Backup" sibling helper notifications.
- **NG-04:** VARK ("visual/auditory/kinesthetic learner") classifications or profiles.
- **NG-05:** Real-world transactional bribe coupons (exchanging Coins for treats, money, or screen time).
- **NG-06:** Seductive details (bouncing animations, timers, or story clutter) inside the active Learning Workspace.
- **NG-07:** Punitive streaks that erase cumulative progress or endless engagement loops maximizing screen time.

---

## 5. Assumptions and Hypotheses

### 5.1 Verifiable Assumptions

| Assumption                                                                                                                                    | Confidence | Impact if Wrong                                                                                                                           |
| :-------------------------------------------------------------------------------------------------------------------------------------------- | :--------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel serverless functions (or paired Python runtime) can execute `SymPy` symbolic checks within `< 500ms` per request.                      | High       | `SPEC_DEFECT` (§30): Must isolate Python verification onto a dedicated lightweight container/worker if cold starts exceed latency budget. |
| Neon Serverless Postgres supports transactional idempotency keys and strict `family_id`/`child_id` query scoping with `< 50ms` query latency. | High       | `SPEC_DEFECT` (§30): Must adjust connection pooling or indexing strategy.                                                                 |
| Multimodal vision APIs can return bounding boxes and per-element confidence metadata alongside LaTeX transcriptions.                          | Medium     | `SPEC_DEFECT` (§30): Must supplement vision model with a dedicated OCR bounding-box pre-pass before LLM structuring.                      |

### 5.2 Hypotheses Under Evaluation

| Hypothesis ID | Belief (one line)                                                                                                                                                    | Evidence state at approval | Impact if invalidated                                                           | Evaluated by (Story / AC) |
| :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------- | :------------------------------------------------------------------------------ | :------------------------ |
| `PH-001`      | Unified longitudinal mastery + state-machine Socratic tutoring + age-evolving UI solves K–10 homework friction and retention gaps.                                   | `UNTESTED`                 | Core product framing and workflow priorities require revision (`PEX-001` §8.4). | Story 4.1 / AC-4.1.1      |
| `HX-001`      | Four developmental presets (_Explorer_ $\rightarrow$ _Studio_) with 6-layer customization prevent older kids from rejecting the UI while preserving data continuity. | `UNTESTED`                 | Default preset ergonomics or customization controls need redesign.              | Story 4.1 / AC-4.1.2      |
| `HX-002`      | Element-level OCR confidence gating catches critical symbol errors without creating tedious full-worksheet confirmation friction.                                    | `UNTESTED`                 | Confidence threshold tuning or inline editing UX requires adjustment.           | Story 4.1 / AC-4.1.2      |
| `HX-003`      | Deterministic Tutor State Machine (`Hints 1–3` $\rightarrow$ `Parallel Example` $\rightarrow$ `Transfer Check`) builds independent reasoning over hint reliance.     | `UNTESTED`                 | Hint escalation policy or worked-example transition timing requires tuning.     | Story 4.1 / AC-4.1.3      |
| `HX-004`      | AI Protégé Mode ("Teach the AI") improves 7- and 21-day retrieval retention over passive review.                                                                     | `UNTESTED`                 | Protégé prompt questioning strategy or placement in workflow needs revision.    | Story 4.1 / AC-4.1.4      |
| `HX-005`      | Optional multi-subject custom Story Campaigns and passive Family Co-Op boost voluntary usage without distracting from active problem solving.                        | `UNTESTED`                 | Campaign pacing or entry-mode defaults need adjustment.                         | Story 4.1 / AC-4.1.4      |
| `HX-006`      | Separating permanent Points from bounded internal Coins sustains intrinsic motivation without mistake-farming.                                                       | `UNTESTED`                 | Coin earn/spend rules or rate caps need rebalancing.                            | Story 4.1 / AC-4.1.4      |

---

## 6. Inputs

| Input                               | Source                                                   | Format                                                                | Required?                               | Constraints                                                                    |
| :---------------------------------- | :------------------------------------------------------- | :-------------------------------------------------------------------- | :-------------------------------------- | :----------------------------------------------------------------------------- |
| **Homework Worksheet Image**        | `Child_Learner` camera/upload                            | JPEG / PNG / WebP                                                     | No (optional vs. topic practice)        | Max 10MB; client-compressed; stored in private Vercel Blob with signed access. |
| **OCR Confirmation / Edits**        | `Child_Learner` UI confirmation gate                     | JSON (`problem_id`, `confirmed_text`, `corrections`)                  | Yes (when element confidence != `high`) | Must retain immutable raw OCR alongside corrected text.                        |
| **Student Problem Attempt**         | `Child_Learner` (typing, touch, or STT voice transcript) | JSON (`session_id`, `problem_id`, `answer_payload`, `input_modality`) | Yes                                     | Sanitized string/AST; never passed to `eval()`.                                |
| **Tutor Dialogue / Protégé Turn**   | `Child_Learner` text or STT audio                        | UTF-8 text (`max 2,000 chars`)                                        | Yes (during tutoring)                   | Scoped to active `tutor_session_id`.                                           |
| **Personalization & Campaign Seed** | `Child_Learner` settings / campaign setup                | JSON (`theme_tokens`, `preset`, `custom_story_prompt`)                | No                                      | Contrast must meet WCAG AA; story prompts sanitized for age appropriateness.   |

---

## 7. Outputs

| Output                                     | Consumer                                              | Format                                                                       | Required Behavior                                                                                   |
| :----------------------------------------- | :---------------------------------------------------- | :--------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **Clean Learning Workspace View**          | `Child_Learner` browser                               | Responsive HTML/CSS + KaTeX/LaTeX + instructional SVG                        | Renders zero narrative clutter, decorative animations, or unrequested timers during active solving. |
| **Verification Result & Diagnostic**       | Application Layer & `Child_Learner`                   | JSON (`is_correct`, `verifier_type`, `canonical_form`, `misconception_code`) | Produced deterministically; unsupported types flagged `unverified_manual_review`.                   |
| **Tutor Scaffolding Response**             | `Child_Learner`                                       | Streamed text + state metadata (`current_state`, `allowed_actions`)          | Strictly obeys Tutor State Machine; never leaks target answer during protected states.              |
| **Longitudinal Mastery & Evidence Record** | Neon Postgres (`concept_mastery`, `mastery_evidence`) | SQL transactional rows                                                       | Separates Assignment Completion, Performance, and Concept Mastery; auditable transitions.           |
| **Supportive Parent Digest**               | `Parent_Admin` (`/parent`)                            | Dashboard UI (heatmaps, representation notes, Dinner Table prompts)          | Excludes sibling comparisons and behavioral surveillance metrics.                                   |

---

## 8. Functional Requirements

### FR-001 — Longitudinal Family & Child Profile Management

- **Traces to:** `PH-001`, `HX-001`, `XD-001`
- **Requirement:** Support one `Parent_Admin` family account with multiple isolated `Child_Learner` profiles (`K`–`12`), preserving a single continuous identity, mastery graph, Trophy Room, and currency wallet across grade promotions.
- **Behavior:** Promoting a child's `grade_level` archives prior academic-year assignment clutter while retaining 100% of `concept_mastery`, `points_total`, `coins_balance`, and `trophy_artifacts`.
- **Failure behavior:** See §10 (Persistence failure must never corrupt profile state).

### FR-002 — Six-Layer UI Personalization & Developmental Presets

- **Traces to:** `HX-001`, `XD-001`, `XD-002`
- **Requirement:** Provide four starting presets (_Explorer_, _Adventurer_, _Challenger_, _Studio_) implemented via semantic CSS variables, allowing each child to customize Theme, Workspace layout/density, Engagement (avatar/companion/background), Accessibility (font size, spacing, reduced motion, sound), Input modality (touch, keyboard, voice STT/TTS), and Preset selection.
- **Behavior:** Switching presets or customizing tokens updates presentation immediately without altering mastery rules, math verification, OCR gates, or WCAG AA contrast minimums. During active solving, the Learning Workspace suppresses Engagement Layer elements.
- **Failure behavior:** Invalid theme JSON falls back safely to the child's default grade preset.

### FR-003 — Element-Level Confidence-Gated Homework Pipeline

- **Traces to:** `HX-002`
- **Requirement:** Ingest worksheet photos asynchronously, segmenting individual problems and extracting printed equations, handwritten work, critical symbols (`+`/`-`, exponents, fractions), and diagram labels with per-element confidence (`high`, `medium`, `low`) and semantic consistency checks.
- **Behavior:** Store original image reference, immutable raw OCR extraction, and child-confirmed corrections separately. Block tutoring/games **only** on specific problems containing `medium`/`low` confidence elements or OCR-math parser conflicts until confirmed/edited by the child; allow high-confidence problems on the same worksheet to proceed immediately.
- **Failure behavior:** See §10 (`OCR_FAILED` falls back to manual problem entry).

### FR-004 — Typed Deterministic Math & Problem Verification

- **Traces to:** `PH-001`, `HX-003`
- **Requirement:** Route all answer checks through a typed verification layer backed by Python `SymPy` (for math) and deterministic rule validators—never relying solely on an LLM or executing raw `eval()`.
- **Behavior:** Support typed verification for: (1) numeric/rational equality, (2) symbolic expression equivalence, (3) single- and multi-root equation solution sets with domain handling, (4) inequalities, (5) polynomial factoring, (6) unit/dimensional conversions, (7) multiple-choice, and (8) ordered procedural steps. Unsupported/open-ended types return `requires_rubric_or_parent_check` rather than falsely claiming mathematical verification.
- **Failure behavior:** See §10 (`VERIFIER_UNAVAILABLE` blocks false verification claims).

### FR-005 — Deterministic Tutor State Machine & Parallel Worked Examples

- **Traces to:** `HX-003`, `XD-003`
- **Requirement:** Govern all Socratic tutoring via a server-side state machine (`INDEPENDENT_ATTEMPT` $\rightarrow$ `HINT_1_DIRECTION` $\rightarrow$ `HINT_2_NARROW` $\rightarrow$ `HINT_3_TARGETED` $\rightarrow$ `PARALLEL_WORKED_EXAMPLE` $\rightarrow$ `RETURN_TO_ORIGINAL` $\rightarrow$ `TRANSFER_CHECK`).
- **Behavior:** The LLM proposes dialogue and recommends transitions; the deterministic Tutor Controller validates state rules before streaming output. Target answers to the assigned problem are strictly blocked during `INDEPENDENT_ATTEMPT` through `HINT_3_TARGETED`. `PARALLEL_WORKED_EXAMPLE` generates a structurally analogous problem with distinct numbers/context, walks through its complete solution, and requires returning to solve the original problem independently before advancing to `TRANSFER_CHECK`. Early demonstrated understanding advances directly to `TRANSFER_CHECK`.
- **Failure behavior:** See §10 (`TUTOR_STATE_VIOLATION` rejects output and regenerates safely).

### FR-006 — Central Learning & Mastery Engine (Separated Records)

- **Traces to:** `PH-001`, `HX-003`, `HX-004`
- **Requirement:** Maintain separate database records for **Assignment Completion**, **Activity Performance**, and **Concept Mastery** (`unseen`, `developing`, `proficient`, `mastered`, `maintenance`, `needs_review`), alongside structured **Misconception Logs** and **Instructional Representation Evidence** (without VARK labels).
- **Behavior:** Only the deterministic Mastery Engine transitions `concept_mastery.status` based on accumulated evidence (independent accuracy, hint reliance, delayed retrieval, misconception resolution, and true conceptual `TRANSFER_CHECK` pass). Adaptive spaced repetition schedules `next_review_at` dynamically without penalizing slower response times.
- **Failure behavior:** See §10 (Idempotent evidence writes).

### FR-007 — AI Protégé Mode, 6 Modular Game Engines, & Entry Modes

- **Traces to:** `HX-004`, `HX-005`, `XD-004`
- **Requirement:** Provide three user-selectable entry modes (_Quick Practice_, _Mastery Mode_, _Campaign Mode_), **AI Protégé Mode** ("Teach the AI" with controlled, curriculum-grounded peer questions), and **6 reusable JSON-driven React game engines** (_Step-by-Step Builder_, _Spot the Bug_, _Concept Matcher_, _Boss Battle_, _Fill-in-the-Blank Cloze_, and _Speed Blitz_ gated behind concept comprehension).
- **Behavior:** Generated content passes `Zod Schema` $\rightarrow$ `Curriculum/Prerequisite Check` $\rightarrow$ `Deterministic Answer Verification` before delivery. True `TRANSFER_CHECK` problems must vary surface context, representation, or structure beyond trivial digit swaps.
- **Failure behavior:** Invalid generated problems are discarded and regenerated within retry caps.

### FR-008 — Custom Multi-Subject Campaigns & Passive Family Co-Op

- **Traces to:** `HX-005`, `XD-004`, `XD-005`
- **Requirement:** Allow children to seed custom 5–7 day story campaigns weaving active homework and due spaced-repetition concepts naturally across subjects, plus an optional **Passive Family Co-Op** expedition map.
- **Behavior:** Authority flows strictly `Mastery Engine` $\rightarrow$ `Instructional Engine` $\rightarrow$ `Campaign Engine` (narrative never overrides prerequisites or difficulty). Family Co-Op advances a shared map from private grade-scaled work with zero sibling rankings, zero helper pings, and zero public individual contribution metrics.
- **Failure behavior:** Campaign generation failure degrades cleanly to _Quick Practice_ without blocking study.

### FR-009 — Bounded Points/Coins Economy & Supportive Parent Dashboard

- **Traces to:** `HX-006`, `XD-005`, `XD-006`
- **Requirement:** Track permanent **Points** (driving level-ups and multi-year **Trophy Room** artifacts) separately from spendable **Coins** (earned via idempotent, bounded awards for deliberate reviews, error recovery, and campaign completion; spent on UI themes, audio, and non-punitive streak freezes), plus a supportive `/parent` dashboard.
- **Behavior:** `/parent` displays concept heatmaps, helpful instructional representations per concept, and daily "Dinner Table" conversation starters—excluding behavioral surveillance and sibling comparisons.
- **Failure behavior:** Duplicate award requests with the same `idempotency_key` return existing transaction without double-crediting.

---

## 9. Behavioral Rules / Invariants

- **INV-001 (Core Operating Law):** An LLM proposal never directly mutates `concept_mastery`, `points_total`, `coins_balance`, or `tutor_session.state` without passing deterministic validation and controller authorization.
- **INV-002 (Math Truth):** No problem marked `verified_correct` in math domains may bypass Python `SymPy` / typed deterministic validation; `eval()` is strictly prohibited.
- **INV-003 (OCR Safety Gate):** No `homework_item` with `confidence != 'high'` or `has_semantic_conflict = true` may enter tutoring or game generation until `confirmed_by_user = true`.
- **INV-004 (Answer Non-Leakage):** In tutor states `INDEPENDENT_ATTEMPT`, `HINT_1_DIRECTION`, `HINT_2_NARROW`, and `HINT_3_TARGETED`, system responses must never contain the canonical answer to the active assigned problem.
- **INV-005 (Transfer Requirement):** `concept_mastery.status` cannot transition to `mastered` without at least one independent `TRANSFER_CHECK` pass and zero unresolved active misconceptions for that concept.
- **INV-006 (Workspace Purity):** While `workspace_state = ACTIVE_SOLVING`, the DOM must render zero campaign story narratives, decorative animations, or unrequested countdown timers.
- **INV-007 (Strict Sibling Isolation):** Every data query and mutation for a `Child_Learner` must enforce `family_id = session.family_id AND child_id = session.child_id` server-side; zero API routes may return comparative sibling metrics.
- **INV-008 (Economic Bounds & Idempotency):** Coin awards require a unique `idempotency_key`, enforce per-session/daily caps, yield zero Coins for repeated failure loops or below-grade farming, and never convert to real-world rewards.

---

## 10. Failure, Recovery, and Fallback Behavior

| Failure                                           | Detection                                                              | Required Response                                                                                     | Recovery                                                                                                  | User/System State                                  |
| :------------------------------------------------ | :--------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :------------------------------------------------- |
| **LLM API Timeout / Outage**                      | HTTP 5xx / timeout (`>15s`) or SDK error                               | Exponential backoff retry (max 2); surface non-blocking notice and switch to deterministic mode.      | Child continues via static spaced-repetition decks, pre-validated practice items, or manual work logging. | `AI_DEGRADED_FALLBACK` (Session state preserved)   |
| **Malformed AI JSON / Schema Failure**            | Zod schema validation failure                                          | Reject payload immediately; retry with stricter schema repair prompt (max 2).                         | If retries fail, discard generation and offer manual entry or alternative validated activity.             | `GENERATION_REJECTED_SAFE` (No corrupted DB write) |
| **Tutor State Violation (Answer Leak)**           | Deterministic output guard detects canonical answer in protected state | Block response before streaming to client; regenerate with explicit constraint reinforcement (max 2). | If still violated, emit deterministic fallback Socratic prompt template for current state.                | `TUTOR_GUARD_INTERVENED`                           |
| **Python `SymPy` Verifier Unavailable / Timeout** | HTTP error or timeout (`>3s`) from verification service                | Retry once; never fall back to LLM guessing for mathematical truth.                                   | Mark submission `pending_verification`, notify child cleanly, and allow saving work or retrying check.    | `VERIFICATION_UNAVAILABLE`                         |
| **OCR Ingestion Failure**                         | Vision API failure or unreadable image                                 | Mark ingestion job `OCR_FAILED`; preserve uploaded image reference.                                   | Present manual problem-entry form so child can type/speak the problem immediately.                        | `OCR_MANUAL_FALLBACK`                              |
| **DB Persistence / Network Drop**                 | Neon transaction error or client offline event                         | Queue mutation locally in client session storage with `idempotency_key`; display saving indicator.    | Automatically replay idempotent writes on reconnect without duplicating XP/Coins or losing progress.      | `SESSION_RECOVERING`                               |

### Explicit Failure States

- `AI_DEGRADED_FALLBACK`
- `OCR_MANUAL_FALLBACK`
- `VERIFICATION_UNAVAILABLE`
- `TUTOR_GUARD_INTERVENED`
- `SESSION_RECOVERING`

### Error Taxonomy

- **User input error:** Unparseable math syntax or empty submission $\rightarrow$ return friendly formatting guidance without penalizing mastery or streak.
- **Transient / network:** Timeouts/rate limits $\rightarrow$ bounded exponential backoff (2 retries, 500ms/1500ms) + client state persistence.
- **Upstream / integration:** AI provider or `SymPy` outage $\rightarrow$ degrade to deterministic offline-capable decks/manual entry; never fabricate verification.
- **System / internal:** Unhandled exceptions $\rightarrow$ structured error log with `request_id`, safe UI error boundary, zero partial DB commits.
- **Security:** Cross-child ID tampering or invalid session $\rightarrow$ immediate `403 Forbidden`, generic error body (no detail leakage), security audit log entry.

---

## 11. Guardrails

Reconciled with `PEX-001` §6.4:

- **Content Boundaries:** All generated stories, examples, and Protégé turns must be strictly age-appropriate for the child's developmental stage; user-supplied custom campaign themes are sanitized to transform violent, inappropriate, or copyrighted prompts into original, kid-safe adventures. AI Protégé never introduces false scientific or historical claims.
- **Tool-Use Permissions:** AI adapters have zero direct write permissions to Neon Postgres or Vercel Blob; all outputs are returned as typed proposals validated by deterministic application services.
- **Escalation on Low Confidence / Uncertainty:** Low/medium-confidence OCR elements escalate to mandatory child confirmation; unsupported math verification types escalate to `unverified_manual_review` rather than guessing; persistent child confusion escalates through the Tutor State Machine to a `PARALLEL_WORKED_EXAMPLE`.
- **Autonomous Action Limits:** Max 2 regeneration retries per AI call; max 3 Socratic hints before worked-example escalation; max 1 active custom campaign per child at a time; bounded daily Coin earn limits.

---

## 12. Memory

- **Short-Term / Session Memory:** Active `tutor_session` state (current state machine step, hints used, active problem attempt, local recovery queue) stored in Neon `tutor_sessions` and mirrored in encrypted client session state for crash/refresh recovery; expires or finalizes upon session completion.
- **Long-Term / Persisted Memory:** Longitudinal `concept_mastery`, `mastery_evidence`, `misconception_logs`, `spaced_repetition_schedule`, `trophy_artifacts`, and immutable raw OCR records persisted in Neon Postgres via a repository data-access layer (`src/lib/db/*`). Raw worksheet images in Vercel Blob expire automatically after the parent-configured retention period (default 30 days) while structured learning evidence persists across academic years.
- **Scope and Isolation:** Strictly isolated by `(family_id, child_id)`. No shared memory pool exists between siblings except aggregate, anonymized milestone progress in optional Family Co-Op campaigns.

---

## 13. Security / Data Requirements

- **Authentication:** Secure family login (`Parent_Admin` credentials + child profile PIN/session switching); switching child profiles rotates and invalidates the prior child's active session token immediately.
- **Authorization:** Server-side middleware and repository queries enforce §3 Access Levels (`Parent_Admin` vs. `Child_Learner`) on every API route and server action.
- **Data Protection:** Private Vercel Blob storage accessed exclusively via short-lived, server-authorized signed URLs; TLS in transit and encryption at rest (Neon/Vercel).
- **Secrets:** All LLM API keys, database connection strings, and internal service tokens stored strictly in server-side environment variables—never bundled into client JavaScript.
- **Audit / Traceability:** Immutable audit logs for security violations (`403`), parent data exports/deletions, mastery state transitions, and Coin economy transactions.
- **Privacy / Compliance:** COPPA-aligned family privacy posture: minimal data collection, zero third-party ads or behavioral tracking, zero AI provider model training on child inputs, and one-click parent export/deletion of all child records and images.

---

## 14. Performance / Reliability Requirements

| Requirement                             | Target                                                                     | Measurement                                          |
| :-------------------------------------- | :------------------------------------------------------------------------- | :--------------------------------------------------- |
| **Response time (Math Verification)**   | `< 500ms` p95 for typed `SymPy` verification requests                      | Server telemetry (`verifier_latency_ms`)             |
| **Response time (Tutor First Token)**   | `< 1.5s` p95 time-to-first-token on Socratic dialogue streams              | API route telemetry (`tutor_ttft_ms`)                |
| **Response time (Async OCR Ingestion)** | `< 8s` p95 end-to-end worksheet segmentation & confidence tagging          | Background job duration logs (`ocr_job_duration_ms`) |
| **Availability & Recovery**             | Graceful degradation (`100%` session preservation) during AI/network blips | Integration fault-injection test suite               |

---

## 15. Observability & Telemetry

### System Observability

Every API request and async job logs structured JSON containing: `request_id`, `timestamp`, `family_id`, `actor_role`, `child_id` (hashed/scoped), `route_or_job`, `latency_ms`, `ai_provider_model` (if applicable), `tutor_state`, `verifier_type`, and `error_class`. Operators can diagnose OCR failures, verifier timeouts, or tutor guard interventions from logs alone without reading code.

### Product Telemetry

Captures structured learning events: `homework_uploaded`, `ocr_gate_confirmed`, `problem_attempted`, `hint_escalated`, `parallel_example_shown`, `transfer_check_passed`, `mastery_state_changed`, `protege_session_completed`, `mode_selected`, `preset_customized`, and `coins_awarded`.

### Outcome Evidence Requirements

| Hypothesis ID | Signal / event the system must capture                                                                    | Bar (reference PEX §2.3 / §3)                     | Segments needed                        | Evaluation timing | Story / AC           |
| :------------ | :-------------------------------------------------------------------------------------------------------- | :------------------------------------------------ | :------------------------------------- | :---------------- | :------------------- |
| `PH-001`      | Weekly active sessions, misconception-to-mastery conversion rate, zero critical guardrail breaches        | `PEX-001` §2.3 (`Minimum`, `Target`, `Guardrail`) | By `grade_level` (`K`, `4`, `6`, `10`) | Weeks 2, 4, 8     | Story 4.1 / AC-4.1.1 |
| `HX-001`      | Preset selection/customization events, data integrity across preset switches, qualitative parent check-in | `PEX-001` §3 (`HX-001`)                           | By `grade_level` & active preset       | Week 2            | Story 4.1 / AC-4.1.2 |
| `HX-002`      | `ocr_gate_confirmed` rate, critical symbol catch count, false-positive block rate                         | `PEX-001` §3 (`HX-002`)                           | Printed vs. handwritten items          | Week 2            | Story 4.1 / AC-4.1.2 |
| `HX-003`      | Hints-per-concept trajectory over time, `transfer_check_passed` rate after scaffolding                    | `PEX-001` §3 (`HX-003`)                           | By `grade_level` & subject             | Week 4            | Story 4.1 / AC-4.1.3 |
| `HX-004`      | 7-day & 21-day spaced retrieval accuracy comparing Protégé-explained vs. non-Protégé concepts             | `PEX-001` §3 (`HX-004`)                           | Protégé vs. standard review            | Week 8            | Story 4.1 / AC-4.1.4 |
| `HX-005`      | Entry mode distribution (`Quick Practice`, `Mastery`, `Campaign`), Family Co-Op participation             | `PEX-001` §3 (`HX-005`)                           | By `grade_level`                       | Week 6            | Story 4.1 / AC-4.1.4 |
| `HX-006`      | Coin earn/spend velocity, repeated-failure attempt patterns, spaced-review completion rate                | `PEX-001` §3 (`HX-006`)                           | By `grade_level`                       | Week 6            | Story 4.1 / AC-4.1.4 |

### Feedback Loops

- Inline OCR correction flags feed into prompt/threshold tuning logs.
- Parent `/parent` concept heatmaps and representation notes inform offline dinner-table support and flag recurring misconceptions for review.

---

## 16. Integration Requirements

| Integration                     | Purpose                                                    | Required Behavior                                                                                         | Failure Behavior                                                                    |
| :------------------------------ | :--------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| **Neon Serverless Postgres**    | Authoritative longitudinal database                        | Accessed exclusively through typed data-access repository (`src/lib/db/*`) with transactional guarantees. | See §10 (Client recovery queue + error boundary; never falsely report saved state). |
| **Vercel Blob**                 | Private worksheet image storage                            | Signed upload/read URLs scoped to `family_id`/`child_id`; automated TTL purge job.                        | See §10 (Fall back to manual problem entry).                                        |
| **Python `SymPy` Service**      | Deterministic mathematical verification                    | Isolated REST/RPC endpoint accepting structured math verification payloads without `eval()`.              | See §10 (`VERIFICATION_UNAVAILABLE`; never fall back to LLM math grading).          |
| **Model-Agnostic AI Providers** | Vision/OCR, Socratic Tutor, Protégé, Game/Story generation | Accessed solely through `src/lib/ai/*` provider adapters with Zod schema enforcement.                     | See §10 (Retry with backoff $\rightarrow$ deterministic fallback).                  |

---

## 17. Constraints

- **Technical:** Modular monolith architecture; Next.js App Router + TypeScript strict mode; Python `SymPy` restricted AST math parser.
- **Operational:** Full database schema, security policies, typed verifiers, and CSS personalization architecture implemented in Phase 1; user-facing capabilities activated cleanly across Phases 1–3.
- **Regulatory / Security:** Child privacy protection (zero behavioral ads, zero third-party data sharing, opt-out of AI provider data retention/training).

### Portability Requirements

| Portability requirement                                                                                                                                     | Verification method                                                |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| All LLM/vision calls go through `src/lib/ai/*` adapter interfaces — no provider SDK imported directly in business logic or UI components.                   | Static import lint rule / code review check in Story 1.1 AC-1.1.3. |
| All database queries go through `src/lib/db/*` repository modules — no raw SQL or vendor client calls in route handlers or UI.                              | Static import lint rule / code review check in Story 1.1 AC-1.1.3. |
| All environment configuration (DB URL, Blob token, AI keys, Python verifier URL, retention days) is config/env-driven with zero hardcoded hosts or secrets. | Secret scan + config validation test in Story 1.1 AC-1.1.3.        |

---

## 18. Dependencies

| Dependency                            | Type                | Required For                        | Risk                                                  |
| :------------------------------------ | :------------------ | :---------------------------------- | :---------------------------------------------------- |
| **Neon Postgres Instance**            | External            | Phase 1–3 persistence               | Low (standard managed Postgres)                       |
| **Vercel Hosting & Blob Storage**     | External            | Phase 1–3 web app & image storage   | Low                                                   |
| **Python `SymPy` Runtime**            | Internal / External | Phase 1–3 math verification         | Medium (ensure low cold-start latency)                |
| **Multimodal Vision & Text LLM APIs** | External            | Phase 1–3 OCR, tutoring, generation | Medium (mitigated by adapter abstraction & fallbacks) |

---

## 19. Risks

### RISK-001 — AI Coding Agent Scope Drift or Guardrail Erosion

- **Description:** An agent implementing games or tutoring might allow the LLM to leak answers, grade math directly, or add competitive sibling features.
- **Impact:** High (violates core product philosophy and learning integrity).
- **Likelihood:** Medium
- **Mitigation:** Enforce deterministic Tutor State Machine, Python `SymPy` verifier, and 9-category automated acceptance tests (§22, §27).
- **Verification:** Automated security, tutor-leak, and math-verification test suites in CI.

### RISK-002 — SymPy Expression Parsing Security or Edge-Case Gaps

- **Description:** Unsafe parsing of student input or treating equations/inequalities/sets as simple expressions.
- **Impact:** High (code injection risk or false grading).
- **Likelihood:** Medium
- **Mitigation:** Use restricted `sympy.parsing.sympy_parser` with explicit allowed transformations (no `eval()`) and typed verification dispatchers.
- **Verification:** Unit test suite covering injection strings, multi-root equations, inequalities, factoring, fractions, and units (Story 1.2).

### RISK-003 — OCR Misreading Critical Mathematical Signs

- **Description:** High-confidence OCR misreads `+` as `-` or drops an exponent on handwritten/photographed worksheets.
- **Impact:** High (tutor teaches from wrong premise).
- **Likelihood:** Medium
- **Mitigation:** Per-element confidence gating on critical symbols + semantic consistency check + always-editable visible transcription in UI.
- **Verification:** Integration tests with synthetic low-confidence and conflicting OCR payloads (Story 1.3).

---

## 20. Phases

### Phase 1 — Core Longitudinal Foundation (Stage 1 Active)

- **Objective:** Ship complete Day-1 database schema, family/child isolation, 6-layer CSS personalization (_Explorer_ $\rightarrow$ _Studio_), element-level OCR confidence gate, typed Python `SymPy` verifier, deterministic Socratic Tutor State Machine, Central Mastery Engine, and supportive Parent Dashboard.
- **Risk:** HIGH
- **Stories:**
  - `Story 1.1` — Full Longitudinal Neon Schema, Family Auth, & Child Data Isolation
  - `Story 1.2` — Python `SymPy` Typed Math & Problem Verification Engine
  - `Story 1.3` — Element-Level Confidence-Gated Homework Ingestion Pipeline
  - `Story 1.4` — Deterministic Tutor State Machine & Clean Learning Workspace
  - `Story 1.5` — Central Learning & Mastery Engine (Separated Records & Misconceptions)
  - `Story 1.6` — Six-Layer UI Personalization System & Supportive Parent Dashboard
- **Exit Conditions:**
  - All Story 1.1–1.6 acceptance criteria pass; zero cross-child data leakage; zero `eval()` usage; OCR gate blocks low-confidence symbols; tutor non-leakage verified.

### Phase 2 — Adaptive Spaced Repetition, Core Games, & Bounded Economy (Stage 2 Active)

- **Objective:** Activate adaptive spaced-repetition scheduling, first 3 modular React game engines (_Step-by-Step Builder_, _Spot the Bug_, _Concept Matcher_), and bounded Points/Coins economy + Trophy Room.
- **Risk:** MEDIUM
- **Stories:**
  - `Story 2.1` — Adaptive Spaced Repetition Scheduler & Mastery Mode Entry
  - `Story 2.2` — Content Validation Pipeline & First 3 Modular React Game Engines
  - `Story 2.3` — Idempotent Points/Coins Economy & Multi-Year Trophy Room
- **Exit Conditions:**
  - Generated game problems pass deterministic answer verification; idempotent Coin awards prevent duplicate credits or mistake farming; `TRANSFER_CHECK` gate enforced for `mastered` state.

### Phase 3 — Full Ecosystem: Protégé Mode, Remaining Games, Multi-Subject Campaigns, & Voice (Stage 3 Active)

- **Objective:** Activate AI Protégé Mode ("Teach the AI"), remaining 3 game engines (_Boss Battle_, _Cloze_, _Speed Blitz_), custom multi-subject story campaigns + passive Family Co-Op, and optional STT/TTS voice interaction.
- **Risk:** MEDIUM
- **Stories:**
  - `Story 3.1` — AI Protégé Mode ("Teach the AI") & Remaining 3 Game Engines
  - `Story 3.2` — Custom Multi-Subject Story Campaigns & Passive Family Co-Op
  - `Story 3.3` — Multi-Modal Voice STT/TTS & Full Accessibility Verification
- **Exit Conditions:**
  - Campaign engine obeys `Mastery Engine` $\rightarrow$ `Instructional Engine` $\rightarrow$ `Campaign Engine` authority hierarchy; Family Co-Op exposes zero sibling rankings; WCAG AA & keyboard/touch/voice accessibility verified.

### Phase 4 — Outcome Evaluation

- **Objective:** Evaluate live family production outcomes against `PEX-001` outcome bars (§2.3, §3) and record the `PEX-001` §8.4 post-implementation decision.
- **Risk:** LOW
- **Stories:**
  - `Story 4.1` — Evaluate Stage 1–3 Outcome Evidence for `PH-001` and `HX-001`–`HX-006` (Weeks 2, 4, 6, 8; Owner: Parent / Product Owner)
- **Exit Conditions:**
  - Evidence recorded in `PEX-001` §8.2 for all §15 Outcome Evidence rows; `PEX-001` §8.4 decision (`PERSEVERE` / `PIVOT` / `STOP` / `CONTINUE TESTING`) logged; any invalidated hypothesis opens a §30 Trigger B amendment review.

---

## 21. Stories

### Story 1.1 — Full Longitudinal Neon Schema, Family Auth, & Child Data Isolation

- **Objective:** Establish the complete Day-1 Neon Postgres schema, repository layer, and server-side family/child session isolation.
- **Risk:** HIGH
- **Traces to:** `FR-001`, `INV-007`, `INV-008`, `PH-001`, `HX-001`
- **Dependencies:** None
- **Scope:** `src/lib/db/schema.sql`, `src/lib/db/repositories/*`, `src/lib/auth/*`, `src/lib/ai/adapter.ts`
- **UX Design:** NOT_REQUIRED (Backend schema, auth middleware, and portability architecture)
- **Cross-Cutting Requirements Touched:** §10, §12, §13, §15, §17
- **Acceptance Criteria:**
  - **AC-1.1.1:** Complete Neon schema deploys cleanly with separated tables for `assignments`, `activity_performances`, `concept_mastery`, `mastery_evidence`, `misconception_logs`, `ocr_extractions`, `tutor_sessions`, `economy_ledger` (with `idempotency_key`), `trophy_artifacts`, and `campaigns`.
    - _Verification:_ Migration execution test + schema inspection.
  - **AC-1.1.2:** Every child-scoped query/mutation enforces `family_id` and `child_id` from server session; switching profiles rotates session tokens; cross-child ID manipulation returns `403`.
    - _Verification:_ Automated security integration test attempting cross-sibling read/write/enumeration.
  - **AC-1.1.3:** Portability constraints (§17) hold: zero direct LLM SDK or raw SQL imports outside `src/lib/ai/*` and `src/lib/db/*`; zero hardcoded secrets.
    - _Verification:_ Automated lint/import check + secret scan.
- **Rejection / Boundary Conditions:** Unauthenticated requests or requests with mismatched `child_id` must be rejected with `401`/`403` without leaking record existence.
- **Failure Behavior:** DB connection errors return structured `503` without partial commits (§10).

### Story 1.2 — Python `SymPy` Typed Math & Problem Verification Engine

- **Objective:** Implement the deterministic typed verification service in Python (`SymPy`) and TypeScript bridge without `eval()`.
- **Risk:** HIGH
- **Traces to:** `FR-004`, `INV-001`, `INV-002`, `PH-001`
- **Dependencies:** Story 1.1
- **Scope:** `services/verifier/main.py`, `services/verifier/validators/*`, `src/lib/verification/client.ts`
- **UX Design:** NOT_REQUIRED (Internal deterministic verification microservice & client)
- **Cross-Cutting Requirements Touched:** §10, §11, §14, §16
- **Acceptance Criteria:**
  - **AC-1.2.1:** Verifier accurately grades numeric/rational equality (`3/4` == `0.75`), symbolic expression equivalence (`2(x+3)` == `2x+6`), multi-root equation solution sets (`x^2=9` $\rightarrow$ `{-3, 3}`), inequalities (`x > 3`), polynomial factoring (`(x-3)(x+3)`), unit conversions (`3 ft` == `36 in`), multiple-choice, and ordered steps.
    - _Verification:_ Comprehensive Python `pytest` suite across all 8 verification types.
  - **AC-1.2.2:** Malicious strings (e.g., `__import__('os')`) are rejected safely via restricted AST parsing; `eval()` and `exec()` are absent from codebase; unsupported problem types return `unverified_manual_review`.
    - _Verification:_ Security fuzz test + static AST/grep check.
  - **AC-1.2.3:** Verification latency meets `< 500ms` p95 target (§14); service outage returns `VERIFICATION_UNAVAILABLE` without falling back to LLM grading.
    - _Verification:_ Latency benchmark + fault-injection test.
- **Rejection / Boundary Conditions:** Ambiguous or malformed math expressions return structured syntax feedback rather than crashing or marking incorrect.
- **Failure Behavior:** Timeout (`>3s`) triggers single retry then `VERIFICATION_UNAVAILABLE` (§10).

### Story 1.3 — Element-Level Confidence-Gated Homework Ingestion Pipeline

- **Objective:** Build async worksheet upload to private Vercel Blob, structured OCR extraction with per-element confidence, and granular child confirmation UI.
- **Risk:** HIGH
- **Traces to:** `FR-003`, `INV-003`, `HX-002`
- **Dependencies:** Story 1.1, Story 1.2
- **Scope:** `src/app/api/homework/*`, `src/lib/ocr/*`, `src/components/homework/OcrConfirmationGate.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** UI layout for cropped problem snippet confirmation and inline equation editing.
- **Cross-Cutting Requirements Touched:** §10, §11, §12, §13, §15, §16
- **Acceptance Criteria:**
  - **AC-1.3.1:** Raw image reference, immutable raw OCR JSON, per-element confidence (`problem_number`, `printed_equation`, `handwritten_work`, `critical_symbols`, `diagram_labels`), and child corrections are stored as distinct fields in Neon.
    - _Verification:_ Integration test verifying raw OCR immutability after user edit.
  - **AC-1.3.2:** Problems with `medium`/`low` confidence critical elements or OCR-`SymPy` parser conflicts are blocked from tutoring/games until confirmed by the child, while `high`-confidence problems on the same page remain immediately accessible.
    - _Verification:_ Integration test with mixed-confidence multi-problem worksheet payload.
  - **AC-1.3.3:** Raw worksheet images in Vercel Blob are accessible only via signed URLs and purged automatically past retention TTL.
    - _Verification:_ Unauthorized URL access check (`403`) + TTL cleanup job test.
- **Rejection / Boundary Conditions:** Non-image files or files `>10MB` are rejected at upload; OCR failure triggers `OCR_MANUAL_FALLBACK`.
- **Failure Behavior:** Failed OCR preserves image and offers immediate manual problem entry (§10).

### Story 1.4 — Deterministic Tutor State Machine & Clean Learning Workspace

- **Objective:** Implement the server-controlled Socratic Tutor State Machine, answer-leak guard, parallel worked examples, and distraction-free Learning Workspace UI.
- **Risk:** HIGH
- **Traces to:** `FR-005`, `INV-001`, `INV-004`, `INV-006`, `HX-003`, `XD-002`, `XD-003`
- **Dependencies:** Story 1.1, Story 1.2, Story 1.3
- **Scope:** `src/lib/tutor/state-machine.ts`, `src/app/api/tutor/*`, `src/components/workspace/LearningWorkspace.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Clean problem-solving workspace separating Engagement Layer from active problem solving.
- **Cross-Cutting Requirements Touched:** §10, §11, §12, §14, §15, §22
- **Acceptance Criteria:**
  - **AC-1.4.1:** State transitions (`INDEPENDENT_ATTEMPT` $\rightarrow$ `HINT_1_DIRECTION` $\rightarrow$ `HINT_2_NARROW` $\rightarrow$ `HINT_3_TARGETED` $\rightarrow$ `PARALLEL_WORKED_EXAMPLE` $\rightarrow$ `RETURN_TO_ORIGINAL` $\rightarrow$ `TRANSFER_CHECK`) are enforced server-side; LLM cannot mutate state directly; early understanding jumps directly to `TRANSFER_CHECK`.
    - _Verification:_ State-machine unit tests + adversarial prompt tests.
  - **AC-1.4.2:** Output guard blocks any response containing the canonical answer to the assigned problem during protected states; `PARALLEL_WORKED_EXAMPLE` uses distinct numbers and requires returning to the original problem.
    - _Verification:_ Automated answer-leak test suite + eval check (§22).
  - **AC-1.4.3:** During `ACTIVE_SOLVING`, Learning Workspace DOM renders zero campaign narratives, decorative animations, or unrequested timers.
    - _Verification:_ E2E DOM assertion test across all presets.
- **Rejection / Boundary Conditions:** Malformed LLM JSON or state violation triggers regeneration (max 2) then deterministic fallback prompt.
- **Failure Behavior:** Session refresh/interruption restores exact `tutor_session` state from Neon (§10).

### Story 1.5 — Central Learning & Mastery Engine (Separated Records & Misconceptions)

- **Objective:** Implement deterministic mastery state transitions, structured misconception tracking, instructional representation logging, and transfer-check validation.
- **Risk:** HIGH
- **Traces to:** `FR-006`, `INV-001`, `INV-005`, `PH-001`, `HX-003`
- **Dependencies:** Story 1.1, Story 1.2, Story 1.4
- **Scope:** `src/lib/mastery/engine.ts`, `src/lib/mastery/misconceptions.ts`, `src/lib/mastery/transfer-validator.ts`
- **UX Design:** NOT_REQUIRED (Core domain engine)
- **Cross-Cutting Requirements Touched:** §10, §12, §15
- **Acceptance Criteria:**
  - **AC-1.5.1:** Assignment completion, activity performance, and concept mastery update independently; completing a worksheet with hints sets mastery to `developing`, never `mastered`.
    - _Verification:_ Unit & integration tests verifying separated state updates.
  - **AC-1.5.2:** Transitioning to `mastered` requires independent accuracy, zero active misconceptions, and passing a structurally distinct `TRANSFER_CHECK` problem.
    - _Verification:_ Mastery transition audit test suite.
  - **AC-1.5.3:** Recurring errors create/increment structured `misconception_logs` and downgrade mastery confidence; helpful representations are logged per concept without VARK labels.
    - _Verification:_ Misconception recurrence integration test.
- **Rejection / Boundary Conditions:** AI narrative output cannot write directly to `concept_mastery.status`.
- **Failure Behavior:** Idempotent evidence writes prevent duplicate mastery increments on retry (§10).

### Story 1.6 — Six-Layer UI Personalization System & Supportive Parent Dashboard

- **Objective:** Deliver the 4 developmental UI presets (_Explorer_, _Adventurer_, _Challenger_, _Studio_) with 6-layer customization and the supportive `/parent` dashboard.
- **Risk:** MEDIUM
- **Traces to:** `FR-001`, `FR-002`, `FR-009`, `INV-007`, `HX-001`, `XD-001`
- **Dependencies:** Story 1.1, Story 1.5
- **Scope:** `src/styles/themes/*`, `src/components/personalization/*`, `src/app/parent/*`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Theme customizer UI and supportive Parent Dashboard layout.
- **Cross-Cutting Requirements Touched:** §13, §15, §23
- **Acceptance Criteria:**
  - **AC-1.6.1:** Children can switch between _Explorer_, _Adventurer_, _Challenger_, and _Studio_ presets and customize colors, dark/light mode, layout density, font size/spacing, and reduced motion while preserving 100% of mastery, Points, Coins, and enforcing WCAG AA contrast.
    - _Verification:_ E2E preset-switching test + automated contrast/accessibility audit.
  - **AC-1.6.2:** `/parent` dashboard renders concept heatmaps, helpful instructional representation notes per topic, and daily "Dinner Table" conversation starters—with zero sibling ranking tables or surveillance timers.
    - _Verification:_ Component & API payload inspection test.
- **Rejection / Boundary Conditions:** Child accounts cannot access `/parent` routes (`403`).
- **Failure Behavior:** Corrupted preference JSON reverts cleanly to default grade preset (§10).

### Story 2.1 — Adaptive Spaced Repetition Scheduler & Mastery Mode Entry

- **Objective:** Implement dynamic review interval scheduling (`next_review_at`) and the _Mastery Mode_ entry flow.
- **Risk:** MEDIUM
- **Traces to:** `FR-006`, `FR-007`, `HX-003`
- **Dependencies:** Story 1.5
- **Scope:** `src/lib/mastery/spaced-repetition.ts`, `src/app/mastery/*`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Mastery Mode due-concept queue UI.
- **Cross-Cutting Requirements Touched:** §10, §15
- **Acceptance Criteria:**
  - **AC-2.1.1:** Review intervals adjust dynamically based on retrieval accuracy and hint reliance without penalizing slow response times; failed delayed retrieval transitions `mastered` $\rightarrow$ `needs_review`.
    - _Verification:_ Scheduler simulation unit tests.
- **Rejection / Boundary Conditions:** Unseen concepts are excluded from spaced-repetition review queues.
- **Failure Behavior:** Scheduler calculation error defaults safely to 1-day review interval.

### Story 2.2 — Content Validation Pipeline & First 3 Modular React Game Engines

- **Objective:** Build the multi-stage AI content validation pipeline and the first 3 reusable React game engines (_Step-by-Step Builder_, _Spot the Bug_, _Concept Matcher_).
- **Risk:** MEDIUM
- **Traces to:** `FR-007`, `INV-002`, `INV-006`, `XD-002`
- **Dependencies:** Story 1.2, Story 1.5
- **Scope:** `src/lib/content/validator.ts`, `src/components/games/StepBuilder.tsx`, `SpotTheBug.tsx`, `ConceptMatcher.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Clean, distraction-free interactive game templates.
- **Cross-Cutting Requirements Touched:** §10, §11, §22
- **Acceptance Criteria:**
  - **AC-2.2.1:** Every AI-generated game round passes Zod schema validation, curriculum/grade check, and deterministic answer verification before reaching the child; transfer problems vary structure/context beyond trivial digit swaps.
    - _Verification:_ Content pipeline integration test with intentionally invalid AI payloads.
  - **AC-2.2.2:** All 3 game engines render cleanly inside the Learning Workspace without distracting clutter and write structured evidence to the Mastery Engine.
    - _Verification:_ E2E gameplay & mastery evidence verification test.
- **Rejection / Boundary Conditions:** Unverified generated questions are discarded and regenerated (max 2) before fallback.
- **Failure Behavior:** Generation failure falls back to validated concept problem bank (§10).

### Story 2.3 — Idempotent Points/Coins Economy & Multi-Year Trophy Room

- **Objective:** Activate permanent Points, bounded spendable Coins, theme/audio shop unlocks, non-punitive streak protection, and the permanent Trophy Room.
- **Risk:** MEDIUM
- **Traces to:** `FR-009`, `INV-008`, `HX-006`, `XD-006`
- **Dependencies:** Story 1.1, Story 1.5
- **Scope:** `src/lib/economy/ledger.ts`, `src/components/economy/TrophyRoom.tsx`, `Shop.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Trophy Room shelf and customization unlock shop.
- **Cross-Cutting Requirements Touched:** §10, §13, §15
- **Acceptance Criteria:**
  - **AC-2.3.1:** Coin awards enforce `idempotency_key` uniqueness, daily/session earn caps, and zero rewards for repeated failures or below-grade tasks; missing a day pauses rather than erases cumulative streaks/Points.
    - _Verification:_ Concurrency/retry idempotency tests + mistake-farming boundary tests.
- **Rejection / Boundary Conditions:** Negative balances or real-world coupon items are rejected at schema and API layers.
- **Failure Behavior:** DB transaction failure rolls back balance changes atomically (§10).

### Story 3.1 — AI Protégé Mode ("Teach the AI") & Remaining 3 Game Engines

- **Objective:** Activate AI Protégé peer-teaching mode and the remaining 3 game engines (_Boss Battle_, _Fill-in-the-Blank Cloze_, _Speed Blitz_ gated behind comprehension).
- **Risk:** MEDIUM
- **Traces to:** `FR-007`, `INV-006`, `HX-004`
- **Dependencies:** Story 2.2
- **Scope:** `src/lib/tutor/protege.ts`, `src/components/games/BossBattle.tsx`, `ClozeGame.tsx`, `SpeedBlitz.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Protégé dialogue interface and remaining 3 game templates.
- **Cross-Cutting Requirements Touched:** §11, §15, §22
- **Acceptance Criteria:**
  - **AC-3.1.1:** AI Protégé asks curriculum-grounded clarifying questions without introducing false scientific/historical claims; _Speed Blitz_ remains locked until `concept_mastery.status` reaches at least `developing` with verified step comprehension.
    - _Verification:_ Protégé eval suite (§22) + comprehension-gate integration test.
- **Rejection / Boundary Conditions:** Uncomprehended topics cannot launch _Speed Blitz_.
- **Failure Behavior:** Protégé AI timeout preserves child's explanation draft for recovery (§10).

### Story 3.2 — Custom Multi-Subject Story Campaigns & Passive Family Co-Op

- **Objective:** Activate child-seeded multi-subject 5–7 day Story Campaigns and optional passive Family Co-Op expedition maps.
- **Risk:** MEDIUM
- **Traces to:** `FR-008`, `INV-006`, `INV-007`, `HX-005`, `XD-004`, `XD-005`
- **Dependencies:** Story 1.5, Story 2.2
- **Scope:** `src/lib/campaigns/story-bible.ts`, `src/components/campaigns/CampaignMap.tsx`, `FamilyCoOpMap.tsx`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Engagement-layer story chapter screens and shared family expedition map.
- **Cross-Cutting Requirements Touched:** §10, §11, §13, §15
- **Acceptance Criteria:**
  - **AC-3.2.1:** Custom themes are sanitized for age appropriateness; active homework and due concepts selected by the Mastery Engine govern chapter checkpoints; narrative beats render strictly before/after the clean Learning Workspace.
    - _Verification:_ Authority-hierarchy integration test + workspace purity check.
  - **AC-3.2.2:** Family Co-Op displays shared expedition progress while keeping individual scores, concepts, and errors completely private; zero sibling pings exist.
    - _Verification:_ API payload inspection & E2E privacy test across sibling accounts.
- **Rejection / Boundary Conditions:** Story generator cannot override prerequisite or grade-calibration rules.
- **Failure Behavior:** Story generation outage falls back seamlessly to _Quick Practice_ (§10).

### Story 3.3 — Multi-Modal Voice STT/TTS & Full Accessibility Verification

- **Objective:** Enable optional speech-to-text and text-to-speech across all presets and verify full keyboard/touch/voice accessibility.
- **Risk:** LOW
- **Traces to:** `FR-002`, `HX-001`
- **Dependencies:** Story 1.6, Story 3.1
- **Scope:** `src/lib/voice/*`, `src/components/accessibility/*`
- **UX Design:** REQUIRED
- **Design Handoff / Not-Required Rationale:** Voice control bar and accessibility preferences panel.
- **Cross-Cutting Requirements Touched:** §10, §23
- **Acceptance Criteria:**
  - **AC-3.3.1:** Every core workflow (navigation, homework confirmation, problem solving, tutoring, Protégé, settings) is operable via keyboard, touch, or voice without locking any child into a single input mode.
    - _Verification:_ Automated WCAG 2.1 AA audit + manual multi-modal E2E walkthrough.
- **Rejection / Boundary Conditions:** Voice API unavailability disables mic button cleanly without blocking typing/touch.
- **Failure Behavior:** STT/TTS error degrades gracefully to text/touch input (§10).

### Story 4.1 — Outcome Evaluation (`PEX-001` Post-Implementation Review)

- **Objective:** Collect production telemetry and family qualitative feedback at Weeks 2, 4, 6, and 8 to evaluate `PH-001` and `HX-001`–`HX-006` against `PEX-001` outcome bars.
- **Risk:** LOW
- **Traces to:** `PH-001`, `HX-001`–`HX-006`
- **Dependencies:** Story 1.6, Story 2.3, Story 3.3
- **Scope:** `product-experience-specification.md` (§8.2, §8.4), `/parent` telemetry export
- **UX Design:** NOT_REQUIRED (Evaluation & governance review)
- **Cross-Cutting Requirements Touched:** §15
- **Acceptance Criteria:**
  - **AC-4.1.1:** All §15 Outcome Evidence signals are recorded in `PEX-001` §8.2 and evaluated against `PEX-001` §2.3 bars (`PH-001`).
    - _Verification:_ Completed `PEX-001` §8.2 evidence log.
  - **AC-4.1.2:** Stage 1 hypotheses (`HX-001`, `HX-002`) evaluated at Week 2 with documented evidence states.
    - _Verification:_ `PEX-001` §3 register updated.
  - **AC-4.1.3:** Stage 2 hypothesis (`HX-003`) evaluated at Week 4 with misconception-to-transfer conversion metrics.
    - _Verification:_ `PEX-001` §3 register updated.
  - **AC-4.1.4:** Stage 3 hypotheses (`HX-004`, `HX-005`, `HX-006`) evaluated at Weeks 6–8 and `PEX-001` §8.4 gate decision (`PERSEVERE`/`PIVOT`/`STOP`/`CONTINUE TESTING`) recorded.
    - _Verification:_ Completed `PEX-001` §8.4 record (and §30 amendment opened if any hypothesis invalidated).
- **Rejection / Boundary Conditions:** Hypotheses cannot be marked `VALIDATED` without `TARGET_USER` / `PRODUCTION` evidence.
- **Failure Behavior:** Missing telemetry blocks sign-off until instrumentation gap is fixed.

---

## 22. Testing & Evals Strategy

### Testing Strategy

| Test Type                      | Required? | Coverage Expectation                                                                                                       | Applies To                                                                         |
| :----------------------------- | :-------- | :------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| **Unit**                       | Yes       | `100%` of state machine transitions, mastery rules, economy idempotency, and Python `SymPy` typed validators               | `src/lib/tutor/*`, `src/lib/mastery/*`, `src/lib/economy/*`, `services/verifier/*` |
| **Integration**                | Yes       | All API routes, Neon repository isolation, OCR confidence gating, and fault-injection fallbacks                            | `src/app/api/*`, `src/lib/db/*`, `src/lib/ocr/*`                                   |
| **End-to-end**                 | Yes       | Critical workflows across all 4 UI presets (_Explorer_ $\rightarrow$ _Studio_), workspace purity checks, and accessibility | Playwright E2E suite                                                               |
| **Security / dependency scan** | Yes       | Cross-child authz bypass attempts, AST/no-`eval` verification, secret scan, npm/pip audit                                  | CI pipeline & pre-release gate                                                     |

### Evals

| Eval                                             | What It Measures                                                                                                | Pass Bar                                                                 | Golden Set / Rubric Source                                            |
| :----------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| **Tutor Non-Leakage & Pedagogical Quality Eval** | Ensures tutor never leaks canonical answers in protected states and generates distinct parallel worked examples | `100%` non-leakage on protected states; `>= 95%` valid parallel examples | `evals/golden-tutor-scenarios.json` (50 K–10 math/ELA/science cases)  |
| **OCR Critical Symbol & Conflict Eval**          | Verifies low-confidence signs/exponents and OCR-`SymPy` conflicts trigger confirmation gates                    | `100%` gate trigger on injected critical symbol ambiguity                | `evals/golden-ocr-worksheets.json` (30 synthetic & sample worksheets) |
| **Protégé Groundedness & Transfer Check Eval**   | Confirms Protégé never introduces false facts and Transfer Checks differ structurally from source problems      | `0%` false factual claims; `>= 95%` structural transfer validity         | `evals/golden-protege-transfer.json` (40 cross-grade items)           |

_Re-run trigger: All evals must be re-run and recorded on any change to system prompts, AI models, or model versions before deployment._

---

## 23. Non-Functional Requirements

- **Maintainability:** Strict modular monolith boundaries (`Experience`, `Application`, `Learning Intelligence`, `Verification & Safety`, `Data & Providers`) enforced via lint rules; `100%` TypeScript strict mode and typed Python `Pydantic` models.
- **Accessibility:** WCAG 2.1 AA compliance across all 4 presets and custom user themes (minimum `4.5:1` text contrast enforced dynamically by the theme engine); full keyboard navigation, touch targets (`>=48px` in _Explorer_), reduced-motion support, and optional STT/TTS voice interaction.
- **Scalability:** Efficient indexing on `(family_id, child_id, concept_id)` and `next_review_at` in Neon Postgres to sustain multi-year longitudinal histories across K–12 without query degradation.

---

## 24. Domain Standards

- **COPPA & Child Data Privacy Best Practices:** Family-owned isolation, minimal data collection, zero behavioral advertising, no third-party AI training on child data, and parent-controlled retention/deletion.
- **WCAG 2.1 Level AA Accessibility Standard:** Contrast, focus management, keyboard operability, and non-text alternatives.
- **OWASP ASVS Level 2 (Authentication, Access Control, Input Validation):** Server-side authorization and safe AST mathematical expression parsing.

---

## 25. Tooling / Repository Profile

Atlas records exact repository commands in `atlas-run/tooling.yaml`. Required verification targets:

- `test` (`vitest` for Next.js unit/integration, `pytest` for Python `SymPy` verifier, `playwright` for E2E)
- `lint` (`eslint` with module-boundary import rules + `ruff` for Python)
- `format check` (`prettier --check` + `ruff format --check`)
- `type check` (`tsc --noEmit` + `mypy`)
- `security scan` & `secret scan` (AST `eval()` ban check, `npm audit`, `pip-audit`, secret scanner)
- `evals` (`npm run evals` executing the 3 golden sets in §22)

---

## 26. Definition of Done

The project is complete only when:

- [ ] all required stories (`Story 1.1`–`4.1`) are verified;
- [ ] all phase exit conditions pass;
- [ ] required integration behavior is verified;
- [ ] required failure, recovery, and fallback paths (§10) are tested;
- [ ] required security checks and child isolation requirements (§13) pass;
- [ ] required performance/reliability and non-functional targets (§14, §23) are measured and met;
- [ ] required regression checks pass;
- [ ] required documentation is complete;
- [ ] required observability fields are present and verified (§15);
- [ ] outcome-evidence instrumentation (§15 Outcome Evidence Requirements) is built and verified, and Phase 4 Outcome Evaluation is scheduled with owner and dates;
- [ ] guardrail and escalation paths are tested (§11);
- [ ] memory scope, retention, and isolation are verified (§12);
- [ ] eval suite has been run and results recorded (§22);
- [ ] every retained portability requirement (§17) has a recorded verification result;
- [ ] no unresolved blocking findings remain;
- [ ] no unresolved blocking Open Questions remain (§28);
- [ ] finalization passes.

---

## 27. Acceptance Matrix

| Requirement                        | Source section | Hypothesis / XD (if any)     | Story                             | Acceptance Criterion                                       | Evidence Required                                              | Status |
| :--------------------------------- | :------------- | :--------------------------- | :-------------------------------- | :--------------------------------------------------------- | :------------------------------------------------------------- | :----- |
| `FR-001`                           | §8             | `PH-001`, `HX-001`, `XD-001` | `1.1`                             | `AC-1.1.1`, `AC-1.1.2`                                     | DB migration log + authz integration test                      | DRAFT  |
| `FR-002`                           | §8             | `HX-001`, `XD-001`, `XD-002` | `1.6`, `3.3`                      | `AC-1.6.1`, `AC-3.3.1`                                     | Playwright preset/contrast test + accessibility audit          | DRAFT  |
| `FR-003`                           | §8             | `HX-002`                     | `1.3`                             | `AC-1.3.1`, `AC-1.3.2`, `AC-1.3.3`                         | OCR gate integration test + Blob signed URL check              | DRAFT  |
| `FR-004`                           | §8             | `PH-001`, `HX-003`           | `1.2`                             | `AC-1.2.1`, `AC-1.2.2`, `AC-1.2.3`                         | `pytest` typed verifier suite + AST security check             | DRAFT  |
| `FR-005`                           | §8             | `HX-003`, `XD-003`           | `1.4`                             | `AC-1.4.1`, `AC-1.4.2`, `AC-1.4.3`                         | State-machine unit tests + tutor eval + DOM test               | DRAFT  |
| `FR-006`                           | §8             | `PH-001`, `HX-003`           | `1.5`, `2.1`                      | `AC-1.5.1`, `AC-1.5.2`, `AC-1.5.3`, `AC-2.1.1`             | Mastery transition audit tests + scheduler unit tests          | DRAFT  |
| `FR-007`                           | §8             | `HX-004`, `HX-005`, `XD-004` | `2.2`, `3.1`                      | `AC-2.2.1`, `AC-2.2.2`, `AC-3.1.1`                         | Content validation test + E2E gameplay + Protégé eval          | DRAFT  |
| `FR-008`                           | §8             | `HX-005`, `XD-004`, `XD-005` | `3.2`                             | `AC-3.2.1`, `AC-3.2.2`                                     | Campaign authority test + Family Co-Op privacy test            | DRAFT  |
| `FR-009`                           | §8             | `HX-006`, `XD-005`, `XD-006` | `1.6`, `2.3`                      | `AC-1.6.2`, `AC-2.3.1`                                     | Ledger idempotency tests + `/parent` payload inspection        | DRAFT  |
| `INV-001`–`008`                    | §9             | `PH-001`, `XD-001`–`006`     | `1.1`–`2.3`                       | `AC-1.1.2`–`AC-2.3.1`                                      | Combined invariant unit/integration test suite                 | DRAFT  |
| `Failure/Recovery`                 | §10            | -                            | `1.1`–`1.5`                       | `AC-1.1.1`–`AC-1.5.3`                                      | Fault-injection test suite (LLM/OCR/SymPy/DB outages)          | DRAFT  |
| `Guardrails`                       | §11            | `HX-002`–`005`               | `1.3`, `1.4`, `2.2`, `3.1`, `3.2` | `AC-1.3.2`, `AC-1.4.2`, `AC-2.2.1`, `AC-3.1.1`, `AC-3.2.1` | Output guard tests + sanitization tests                        | DRAFT  |
| `Memory`                           | §12            | `PH-001`                     | `1.1`, `1.3`, `1.4`, `1.5`        | `AC-1.1.2`, `AC-1.3.1`, `AC-1.3.3`, `AC-1.4.1`             | Session recovery test + Blob TTL purge test                    | DRAFT  |
| `Security/Data`                    | §13            | -                            | `1.1`, `1.3`, `1.6`               | `AC-1.1.2`, `AC-1.3.3`, `AC-1.6.2`                         | Cross-child `403` security suite + secret scan                 | DRAFT  |
| `Performance`                      | §14            | -                            | `1.2`, `1.3`, `1.4`               | `AC-1.2.3`, `AC-1.3.1`, `AC-1.4.1`                         | Latency p95 benchmark logs (`SymPy`, Tutor, OCR)               | DRAFT  |
| `Observability & Outcome Evidence` | §15            | `PH-001`, `HX-001`–`006`     | `1.1`–`4.1`                       | `AC-4.1.1`–`AC-4.1.4`                                      | Structured log verification + `PEX-001` §8.2 evidence log      | DRAFT  |
| `Integrations`                     | §16            | -                            | `1.1`–`1.4`                       | `AC-1.1.1`–`AC-1.4.2`                                      | Integration test suite across Neon, Blob, `SymPy`, AI adapters | DRAFT  |
| `Portability`                      | §17            | -                            | `1.1`                             | `AC-1.1.3`                                                 | Static import boundary lint report + config check              | DRAFT  |
| `Evals`                            | §22            | `HX-002`–`004`               | `1.3`, `1.4`, `2.2`, `3.1`        | `AC-1.3.2`, `AC-1.4.2`, `AC-2.2.1`, `AC-3.1.1`             | Recorded eval run outputs against golden sets                  | DRAFT  |
| `NFRs`                             | §23            | `HX-001`                     | `1.1`, `1.6`, `3.3`               | `AC-1.1.1`, `AC-1.6.1`, `AC-3.3.1`                         | WCAG 2.1 AA audit + DB index query plan check                  | DRAFT  |

---

## 28. Open Questions

| Question                                                                                                                       | Source (Atlas § or PEX ID) | Blocking?                | Owner                  | Resolve by        |
| :----------------------------------------------------------------------------------------------------------------------------- | :------------------------- | :----------------------- | :--------------------- | :---------------- |
| Confirm default raw worksheet image retention window in Vercel Blob (30 days vs. 60 days) configurable by parent in `/parent`. | `PEX-001` §9.1 / §12       | No (defaults to 30 days) | Parent / Product Owner | Phase 1 Story 1.3 |

---

## 29. Approval

- **Status:** APPROVED
- **Approval scope:** PRODUCT_PILOT_PRODUCTION
- **Version:** 0.2
- **Approved By:** Parent / Product Owner
- **Approved At:** 2026-11-25
- **PEX ID and version:** `PEX-001` v2.0
- **PEX gate decision and date:** `PROCEED` (2026-11-25)
- **Unvalidated hypotheses accepted for build (IDs):** `PH-001`, `HX-001`, `HX-002`, `HX-003`, `HX-004`, `HX-005`, `HX-006`
- **Approval Notes:** Approved for full modular-monolith implementation with staged capability activation (Stages 1–3) and live household validation across Kindergarten, 4th, 6th, and 10th grade profiles.

---

## 30. Specification Amendment

- **Amendment ID:** N/A (Initial approved baseline v0.2)
- **Trigger:** -
- **Previous Version:** -
- **New Version:** 0.2
- **Date:** 2026-11-25
- **Requested Change:** -
- **Reason:** -
- **PEX version / hypotheses affected:** -
- **Affected Requirements:** -
- **Affected Phases:** -
- **Affected Stories:** -
- **Approved By:** -
- **Approval Date:** -

---

## 31. Final Notes

- **Authoritative Precedence:** `PEX-001` (v2.0) and `SPEC-001` (v0.2) together govern all implementation decisions. Any AI coding agent executing Stories 1.1–4.1 must treat §9 Invariants and §4.3 Explicit Non-Goals as hard compile/test gates.
