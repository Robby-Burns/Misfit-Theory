# Product Experience Specification

| Field                             | Value                                          |
| :-------------------------------- | :--------------------------------------------- |
| **Status**                        | APPROVED                                       |
| **Template version**              | 0.3.1                                          |
| **Document version**              | 3.0                                            |
| **PEX ID**                        | PEX-001                                        |
| **Project**                       | Misfit Theory                                  |
| **Owner**                         | Parent / Product Owner                         |
| **Risk level**                    | HIGH (LOW \| MEDIUM \| HIGH)                   |
| **Updated at**                    | 2026-11-25                                     |
| **Approved by**                   | Parent / Product Owner                         |
| **Approved at**                   | 2026-11-25                                     |
| **Gate decision**                 | PROCEED \| REVISE \| DEFER \| STOP (`PROCEED`) |
| **Atlas technical specification** | `project-specification.md` (SPEC-001)          |
| **Atlas version handed off**      | 0.3                                            |

---

> This document is the human/product reasoning layer that comes before the Atlas technical specification. It records the problem we believe is worth solving, the experience we currently believe will help, the outcomes we expect, and how we will learn whether we were right.
>
> It is not a full UX deliverable, a replacement for user research, or a technical contract. Use one lightweight spec; scale the depth of evidence and prototyping to the uncertainty and risk of the decision.

---

## 1. Decision Overview

### 1.1 Product or initiative

**Misfit Theory** — _An independent learning movement._

**Core Manifesto & Onboarding Ethos:**

> **DON'T JUST ACCEPT IT. FIGURE IT OUT.**  
> Question everything. Make mistakes. Find your way.

### 1.2 Decision this spec supports

Authorizing the architecture and phased implementation of **Misfit Theory**, a unified, family-owned K–12 longitudinal learning platform built for four children spanning Kindergarten, 4th, 6th, and 10th grade—combining deterministic math verification (`SymPy`), element-level confidence-gated homework OCR, state-machine Socratic scaffolding, AI Protégé teaching, 6 modular game engines, and customizable multi-subject story campaigns.

### 1.3 Objective

Empower all four children to question rules, learn from mistakes without fear, and build genuine, independent conceptual mastery, retention, and transfer across school subjects—while maintaining intrinsic motivation, developmental dignity from Kindergarten through high school graduation, and supportive parent visibility without surveillance or sibling competition.

### 1.4 Scope for this decision

- **In scope:**
  - **Brand & Ethos Integration:** **Misfit Theory** (_"An independent learning movement"_) with onboarding copy framing "Misfit" positively around curiosity, independent thinking, and figuring things out rather than memorizing passively.
  - **Unified Longitudinal Architecture:** Single multi-child account (`family_id` + isolated `child_id` profiles) on Next.js (Vercel), Neon (Postgres), Vercel Blob, and Python (`SymPy`).
  - **Six-Layer Personalization Engine:** Four starting developmental presets (_Explorer_, _Adventurer_, _Challenger_, _Studio_) customizable across Theme, Workspace layout, Engagement, Accessibility, Input modality, and Preset selection.
  - **Two-Stage Homework Pipeline:** Async image ingestion with element-level OCR confidence gating (`problem_number`, `printed_equation`, `handwritten_work`, `critical_symbols`, `diagram_labels`) and immutable raw extraction storage.
  - **Central Learning & Mastery Engine:** Separates Assignment Completion, Activity Performance, and Concept Mastery (`unseen`, `developing`, `proficient`, `mastered`, `maintenance`, `needs_review`), paired with structured Misconception Logs and Adaptive Spaced Repetition.
  - **Instructional & Play Engines:** Deterministic Socratic Tutor State Machine, AI Protégé ("Teach the AI") mode, 3 Entry Modes (_Quick Practice_, _Mastery Mode_, _Campaign Mode_), 6 reusable React game engines, and custom multi-subject campaigns + passive Family Co-Op.
  - **Dual Economy & Supportive Parent Dashboard (`/parent`):** Permanent Points (Trophy Room) + bounded spendable Coins (internal customization only) + non-surveillance parent heatmaps and daily "Dinner Table" conversation starters.
- **Out of scope / explicit non-goals:**
  - Competitive sibling leaderboards, cross-child rankings, public weakness indicators, or "Call for Backup" sibling tutoring pings.
  - Rigid VARK ("visual/auditory/kinesthetic learner") categorization.
  - Real-world transactional bribe coupons (e.g., trading app coins for treats or screen time).
  - LLM-only math grading or solving without deterministic verification.
  - Distracting animations, countdown timers, or narrative clutter ("seductive details") inside the active Learning Workspace.
  - Punitive streaks that erase cumulative progress on missed days, or endless engagement loops designed to maximize screen time.

### 1.5 Uncertainty and risk

- **Risk level:** HIGH (must match front matter)
- **Key uncertainties & risks:**
  - **Child safety & data isolation:** Multi-child family environment storing educational records, handwritten homework photos, and AI interactions requires strict row-level authorization and retention controls.
  - **AI mathematical & OCR hallucination:** Misreading a handwritten negative sign or letting an LLM grade algebra could teach incorrect concepts or unfairly penalize a child.
  - **Developmental span (K–10th):** An interface or currency system that appeals to a Kindergartener risks feeling patronizing to a 10th grader, while a high-school workspace overwhelms a 5-year-old.
  - **Brand framing for younger learners:** Ensuring the word _"Misfit"_ is framed strictly as _"independent thinkers who figure things out"_ so younger or struggling learners never interpret it negatively.
  - **Overjustification & reward farming:** Improperly calibrated Coins or hints could encourage mistake-farming or erode intrinsic curiosity.
  - **Scope overload:** Building all six game engines, voice loops, and campaigns simultaneously risks half-built features unless governed by a full Day-1 architecture with staged capability activation.

### 1.6 Related artifacts

- **Atlas technical specification:** `project-specification.md` (`SPEC-001` v0.3)
- **Independent Plan Review:** `implementation-plan-review.md` (`PLAN-REVIEW-001`)
- **Prototype:** N/A — moving directly to staged full-architecture implementation with live family validation.

---

## 2. Problem Hypothesis and Expected Outcome

### 2.1 Problem Hypothesis

> We believe K–12 children across wide developmental stages (Kindergarten through 10th grade) experience declining intrinsic motivation, passive answer-copying, and fragmented skill retention when using generic off-the-shelf ed-tech apps or unguarded AI chatbots for schoolwork, because existing tools either rely on childish cartoon gamification and sibling/peer comparisons that alienate older learners, dump direct answers without scaffolding reasoning, or fail to track longitudinal misconceptions and conceptual transfer across years.

- **Hypothesis ID:** PH-001
- **Work state / Evidence state:** see the §3 register row for PH-001.
- **Parent:** -

### 2.2 What we currently know

- **Observed or reported:** Off-the-shelf apps lock kids into rigid grade/cartoon silos that middle and high schoolers reject; standard AI chatbots hand over final answers immediately and occasionally miscalculate multi-step math; typing long math problems creates high friction for younger children.
- **Assumed or inferred:** Positioning **Misfit Theory** as _"An independent learning movement"_—backed by deterministic math verification (`SymPy`), state-machine Socratic tutoring, a longitudinal Mastery Engine, user-owned UI personalization, and optional custom multi-subject campaigns—will sustain voluntary engagement and deeper conceptual retention across all four children.
- **What could make this problem smaller, different, or wrong:** Children may prefer using Quick Practice directly over custom story campaigns; voice STT/TTS latency or handwriting OCR friction on messy pencil worksheets could slow down homework capture if confirmation flows are cumbersome.

### 2.3 Expected outcome (single source of truth for top-level outcome bars)

If the problem is real and **Misfit Theory** helps, we expect all four children to voluntarily use the platform for homework support and skill review, treat mistakes as normal fuel for figuring things out via Socratic scaffolding rather than answer-dumping, and demonstrate independent conceptual transfer over time without parent micromanagement.

| Outcome level                | Expected result                                                                                                                                                                 | How it will be recognized                                                                                                                                              |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Minimum acceptable**       | All 4 children complete homework capture and Socratic/practice sessions reliably without OCR/math errors or UI rejection across K–10.                                           | Weekly active usage by all 4 profiles; zero unconfirmed OCR tutoring incidents; positive parent/child usability feedback.                                              |
| **Target**                   | Children independently resolve diagnosed misconceptions via Socratic hints/worked examples and pass delayed `TRANSFER_CHECK` validations across subjects.                       | $\ge 70\%$ of assisted homework misconceptions progress to `proficient` or `mastered` via independent transfer checks within 14 days.                                  |
| **Excellent**                | Sustained multi-month voluntary retention across all 4 ages; older children actively customize _Studio/Challenger_ workspaces and use _Protégé Mode_ without needing reminders. | Consistent multi-week voluntary sessions across K–10; self-initiated _Mastery Mode_ reviews and _Protégé_ explanations; declining hint dependency per mastered domain. |
| **Guardrail / unacceptable** | Answer-dumping by tutor, false math grading, cross-sibling data leakage, sibling comparison friction, or transactional reward farming.                                          | Zero occurrences of tutor leaking target answer during protected states; zero cross-child data access; zero reward-farming loops.                                      |

- **Evaluation timing:** Staged evaluation after Phase 1 core deployment (2 weeks), Phase 2 expansion (4 weeks), and Phase 3 full rollout (8 weeks).
- **Owner:** Parent / Product Owner

> **HD Value Hypothesis:** If we solve fragmented, answer-dumping, and age-rigid homework support with **Misfit Theory** for our four children (K–10th), voluntary mastery progression and independent conceptual transfer will reach $\ge 70\%$ misconception recovery without violating developmental dignity, workspace focus, or sibling cooperation guardrails.

---

## 3. Hypothesis Register

| ID         | Parent | Type            | Hypothesis                                                                                                                                                                                                                                | Expected outcome or signal                                                                                                                                   | Evidence / evaluation timing                                 | Work state | Evidence state |
| :--------- | :----- | :-------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- | :--------- | :------------- |
| **PH-001** | -      | Problem         | Unified longitudinal mastery + state-machine Socratic tutoring + age-evolving UI in **Misfit Theory** solves K–10 homework friction and retention gaps.                                                                                   | Min: reliable K–10 usage; Target: $\ge 70\%$ misconception transfer recovery; Guardrail: zero answer leaks or math grading errors.                           | Family production telemetry & observation at Weeks 2, 4, 8.  | DESIGNED   | UNTESTED       |
| **HX-001** | PH-001 | Experience      | Providing 4 developmental presets (_Explorer_ $\rightarrow$ _Studio_) with 6-layer personal customization prevents older children (6th/10th) from outgrowing or rejecting the platform while supporting K/4th.                            | Both older kids actively use and customize their workspaces without expressing "babyish UI" friction; switching presets preserves 100% of longitudinal data. | Child preference telemetry & qualitative check-in (Week 2).  | DESIGNED   | UNTESTED       |
| **HX-002** | PH-001 | Workflow        | Element-level OCR confidence gating (blocking only ambiguous problems/symbols) prevents tutor hallucinations without creating tedious full-page confirmation friction.                                                                    | $< 10\%$ false-positive blocks on clean print; $100\%$ of low-confidence critical symbols confirmed before tutoring.                                         | OCR confirmation logs & session completion time (Week 2).    | DESIGNED   | UNTESTED       |
| **HX-003** | PH-001 | AI / Solution   | Enforcing a deterministic Tutor State Machine (`Attempt` $\rightarrow$ `Hints 1–3` $\rightarrow$ `Parallel Worked Example` $\rightarrow$ `Return` $\rightarrow$ `Transfer Check`) builds independent reasoning rather than AI dependence. | Hint count per concept decreases over repeated encounters; $\ge 70\%$ pass rate on independent `TRANSFER_CHECK` problems.                                    | `tutor_sessions` & `concept_mastery` evidence logs (Week 4). | DESIGNED   | UNTESTED       |
| **HX-004** | PH-001 | AI / Solution   | AI Protégé Mode ("Teach the AI") deepens conceptual organization and retention compared to passive review alone.                                                                                                                          | Children who complete a Protégé explanation show higher 7-day and 21-day spaced retrieval accuracy on that concept.                                          | Spaced-repetition retrieval comparison (Week 8).             | DESIGNED   | UNTESTED       |
| **HX-005** | PH-001 | Experience      | Optional multi-subject custom Story Campaigns and passive Family Co-Op increase voluntary engagement while keeping the active problem-solving workspace distraction-free.                                                                 | Children opt into custom campaigns voluntarily while still using Quick Practice for urgent homework; zero sibling comparison friction.                       | Mode selection ratios & family check-in (Week 6).            | DESIGNED   | UNTESTED       |
| **HX-006** | PH-001 | Outcome / Value | Separating permanent Points (mastery/Trophy Room) from bounded Coins (grit/review customization) sustains intrinsic curiosity without mistake-farming.                                                                                    | Zero repeated-failure farming spikes; sustained engagement after unlocking initial favorite themes.                                                          | Economy audit logs & usage retention (Week 6).               | DESIGNED   | UNTESTED       |

---

## 4. User, Context, and Goal

### 4.1 Primary user

Four siblings in one household spanning four distinct developmental and academic stages:

1. **Kindergarten Student (Age ~5–6):** Pre-reader/early reader; requires voice-first STT/TTS, large tap targets, and concrete visual feedback.
2. **4th Grade Student (Age ~9–10):** Transitional independent learner; benefits from visual diagrams, structured step scaffolding, and adventure framing.
3. **6th Grade Student (Age ~11–12):** Middle-school learner; needs multi-subject organization, skill trees, and autonomy without childish tropes.
4. **10th Grade Student (Age ~15–16):** High-school learner; requires a mature, low-distraction workspace, LaTeX math/science notation, analytical Socratic dialogue, and mock test prep.

### 4.2 User context

After-school homework and independent study sessions at home on tablets, laptops, or phones—ranging from quick 10-minute homework stuck-busting on a physical worksheet to multi-day review leading up to Friday quizzes or unit exams.

### 4.3 User goal

Understand and complete school assignments accurately, question concepts deeply, recover from mistakes without being handed answers, retain knowledge over weeks/months, and customize a personal learning environment that feels respectful of their age.

### 4.4 Other people or systems involved

| Actor or system                                                      | Relationship to the user goal                                                                                                        | Important constraint                                                               | Atlas §3 actor / access (when known)                                                 |
| :------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **Parent / Administrator**                                           | Configures family profiles, views concept heatmaps, and uses daily "Dinner Table" conversation starters to support learning offline. | Dashboard must be supportive, never behavioral surveillance or sibling comparison. | `Parent_Admin` — Full family admin (`Read/Write/Admin` on family config & summaries) |
| **Child Learner (K–10)**                                             | Captures homework, solves problems, interacts with tutor/games/campaigns, and customizes own workspace.                              | Strict isolation: cannot read, enumerate, or infer any sibling's records.          | `Child_Learner` — `Read/Write` scoped strictly to own `child_id`                     |
| **Deterministic Verification Engine (`SymPy` + Typed Validators)**   | Computes mathematical truth, validates equivalence/sets/units, and enforces state transitions.                                       | Never bypassed by LLM; no unsafe `eval()`.                                         | `Verification_Service` — Internal system actor (`Read/Write` verification results)   |
| **AI Orchestration Layer (Vision/OCR, Tutor, Protégé, Content Gen)** | Extracts worksheet text/handwriting, generates Socratic dialogue, and drafts structured game/story payloads.                         | Proposes outputs only; cannot mutate authoritative mastery states directly.        | `AI_Orchestrator` — Internal system actor (Validated structured proposals only)      |

### 4.5 User-level definition of done

A child logs into **Misfit Theory**, snaps a photo of homework (or picks a grade-level topic), confirms any uncertain OCR reads, works through problems in a clean workspace with bounded Socratic guidance or modular games, earns meaningful mastery progress and customization unlocks, and logs off having genuinely figured out the material on their own terms.

---

## 5. Primary Workflow

```
Child selects profile & entry mode (Quick Practice | Mastery Mode | Campaign Mode)
        ->
[If Homework] Snap photo -> Stage 1 OCR & handwriting extraction with element confidence
        ->
[If medium/low confidence or math conflict] Child confirms/edits cropped snippet
        ->
Clean Learning Workspace presents problem + relevant instructional visual
        ->
Child submits attempt -> Deterministic Typed Verifier (SymPy / Validator) checks answer
        ->
[If incorrect/stuck] Deterministic Tutor State Machine guides (Hints 1-3 -> Parallel Example -> Return)
        ->
[If correct] Mastery Engine updates evidence -> schedules Spaced Review & Transfer Check -> awards Points/Coins
```

| Step  | User intent or action                                                                           | System response                                                                                                                                                            | Important decision, risk, or signal                                                                         |
| :---- | :---------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| **1** | Child logs into their profile and chooses _Quick Practice_, _Mastery Mode_, or _Campaign Mode_. | Displays **Misfit Theory** personalized workspace (6-layer tokens) and queries Mastery Engine for due concepts or active homework.                                         | Switching UI presets must preserve 100% of underlying mastery and progression data.                         |
| **2** | Child uploads a photo of a physical homework worksheet.                                         | Runs async ingestion: segments problems, extracts printed text + handwriting, and assigns per-element confidence scores.                                                   | **Risk:** Misread sign/digit. **Control:** Block only affected low/medium-confidence items until confirmed. |
| **3** | Child solves a problem in the clean Learning Workspace.                                         | Hides story clutter/timers; renders problem + relevant diagram; routes submitted answer to Python `SymPy` / typed validator.                                               | **Signal:** Captures independent accuracy, hint count, and misconception code.                              |
| **4** | Child gets stuck or submits an incorrect answer.                                                | Tutor State Machine advances one step (`Hint 1` $\rightarrow$ `Hint 2` $\rightarrow$ `Hint 3` $\rightarrow$ `Parallel Worked Example` $\rightarrow$ `Return to Original`). | **Guardrail:** LLM cannot reveal target answer during protected states.                                     |
| **5** | Child solves original problem and passes a subsequent `TRANSFER_CHECK`.                         | Mastery Engine transitions concept state toward `mastered`, sets adaptive review date, and awards Points/Coins idempotently.                                               | **Signal:** Distinguishes assisted recovery from independent conceptual transfer.                           |

_Important states to represent:_ `OCR_PENDING`, `OCR_NEEDS_CONFIRMATION`, `WORKSPACE_SOLVING`, `TUTOR_SCAFFOLDING`, `PARALLEL_EXAMPLE_ACTIVE`, `TRANSFER_CHECK_REQUIRED`, `SESSION_COMPLETE_CELEBRATION`, `AI_DEGRADED_MANUAL_FALLBACK`.

---

## 6. Experience Direction

### 6.1 Solution / Experience Hypothesis

We believe **Misfit Theory**—combining a **longitudinal Mastery Engine** with **deterministic math verification**, **state-machine Socratic tutoring**, and **six-layer personal workspace ownership**—will enable all four children (K–10th) to build independent mastery and voluntary study habits without outgrowing the platform.

_Hypothesis IDs addressed:_ `PH-001`, `HX-001`, `HX-002`, `HX-003`, `HX-004`, `HX-005`, `HX-006`

### 6.2 Experience principles

- **Question Everything & Make Mistakes Safely:** Frame mistakes as essential clues for figuring things out rather than failures or penalties.
- **Progressive Independence:** Help only as much as needed, then fade support and verify independent transfer.
- **Clean Cognitive Workspace:** Separate story/rewards (Engagement Layer) from active problem-solving (Learning Workspace).
- **Developmental Dignity & Ownership:** Default to age-appropriate presets (_Explorer_ $\rightarrow$ _Studio_), while empowering children to customize their space freely within accessibility and safety rules.
- **Cooperation Without Comparison:** Support passive shared family adventures while keeping individual performance strictly private and self-referenced.
- **Transparency Over False Certainty:** Surface OCR and AI uncertainty clearly so children never get lectured based on a misread symbol.

### 6.3 Key experience decisions

| ID         | Decision                                                                                                    | Rationale                                                                                                                                                           | Hypothesis supported | Alternative considered / consequence                                                                              |
| :--------- | :---------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **XD-001** | **Four Developmental Presets + 6-Layer Personalization** (_Explorer_, _Adventurer_, _Challenger_, _Studio_) | Prevents middle/high schoolers from rejecting a "kids' app" while giving every child ownership over colors, layout, audio, and input mode.                          | `HX-001`             | Rigid grade-locked UI skins (rejected: treats developmental presets as cages rather than defaults).               |
| **XD-002** | **Hard Separation of Engagement Layer vs. Learning Workspace**                                              | Prevents "seductive details" from splitting working memory during active problem solving (Cognitive Load Theory).                                                   | `HX-005`             | Animated monsters/timers overlaid on math problems (rejected: impairs comprehension).                             |
| **XD-003** | **Deterministic Tutor State Machine with Parallel Worked Examples**                                         | Prevents endless frustrating hint loops and prevents LLM answer-dumping while ensuring worked examples use distinct numbers.                                        | `HX-003`             | Freeform LLM Socratic prompting (rejected: inconsistent boundary enforcement).                                    |
| **XD-004** | **Three Entry Modes (_Quick Practice_, _Mastery Mode_, _Campaign Mode_)**                                   | Ensures story campaigns remain an optional motivational wrapper rather than an obstacle when a child just wants to finish 10 math problems.                         | `HX-005`             | Mandatory story wrapper for every session (rejected: causes friction during quick homework).                      |
| **XD-005** | **Passive Family Co-Op + Zero Sibling Leaderboards or Helper Pings**                                        | Avoids unfair comparisons across K–10 age gaps and prevents turning older siblings into unpaid, annoyed tutors.                                                     | `HX-005`             | Competitive sibling leaderboards and "Call for Backup" pings (rejected: creates social comparison and annoyance). |
| **XD-006** | **Dual Economy: Permanent Points + Bounded Internal Coins**                                                 | Celebrates competence via permanent Trophy Room artifacts while rewarding deliberate review/recovery with cosmetic Coins—avoiding real-world bribes.                | `HX-006`             | Real-world treat coupons or clicking-volume rewards (rejected: Overjustification Effect & mistake farming).       |
| **XD-007** | **Misfit Theory Brand Voice & Positive Framing**                                                            | Anchors the platform around independent inquiry (_"An independent learning movement"_) while ensuring onboarding copy never makes younger kids feel "out of place." | `PH-001`, `HX-001`   | Generic ed-tech naming or sub-branding every feature (rejected: feels like school software or clutters UI).       |

### 6.4 AI behavior, if applicable

- **Where AI appears:** (1) Stage 1 worksheet OCR & handwriting parsing; (2) Stage 2 Socratic hint dialogue & parallel worked example framing; (3) AI Protégé peer questioning; (4) Structured game & custom story chapter generation; (5) Parent "Dinner Table" digest synthesis.
- **What the user must understand about its output:** AI acts as a coach and sparring partner, never as the ultimate mathematical authority; OCR transcriptions are machine interpretations that the child can edit at any time.
- **Evidence, confidence, or uncertainty shown to the user:** Per-problem/per-element OCR confidence badges (`High`, `Medium`, `Low`) with cropped source image snippets; explicit attribution of how mastery status was calculated from independent vs. assisted attempts.
- **What requires human review or approval:** Any `medium` or `low` confidence OCR read or mathematical conflict requires child confirmation before tutoring; parent controls profile creation, image retention windows, and data deletion.
- **What happens when AI is unavailable, wrong, or low-confidence:** System falls back gracefully to manual problem entry, static spaced-repetition decks, or clean session pause without losing state or corrupting mastery records.

---

## 7. Interactive Prototype

### 7.1 Prototype purpose

`N/A - Building full production modular monolith directly with staged capability activation (Stages 1–3) and live validation across the four target children in the household.`

### 7.2 Prototype scope

`N/A - Replaced by Stage 1 Core Foundation deployment in live family environment.`

### 7.3 Prototype record

- **Format:** other (Direct Modular Monolith Build — Stage 1 Core Foundation)
- **Status:** READY_FOR_HANDOFF
- **Location:** `project-specification.md` (`SPEC-001` v0.3)
- **Last reviewed:** 2026-11-25
- **Reviewed by:** Parent / Product Owner

### 7.4 Chat iteration loop

`N/A - Iterative refinement completed across PEX v1.0–v3.0 and independent architectural reviews prior to build.`

---

## 8. Evidence and Validation Plan

### 8.1 Planned evidence

| Question                                                                                                                                | Hypothesis ID | Method                                        | Source type needed | Method-specific pass bar (outcome bars live in §2.3 / §3)                                  | When evaluated          | Owner                  |
| :-------------------------------------------------------------------------------------------------------------------------------------- | :------------ | :-------------------------------------------- | :----------------- | :----------------------------------------------------------------------------------------- | :---------------------- | :--------------------- |
| Do all 4 children adopt **Misfit Theory**, their UI presets, and theme customization without data loss or age-appropriateness friction? | `HX-001`      | Usage telemetry + family check-in             | TARGET_USER        | All 4 children actively use platform in Week 1–2; 0 preset-switch data bugs.               | Week 2 (Stage 1 review) | Parent / Product Owner |
| Does element-level OCR gating catch misread signs/digits without blocking clean problems?                                               | `HX-002`      | OCR gate logs + error audit                   | PRODUCTION         | $100\%$ of low-confidence critical symbols gated; $<10\%$ false blocks on clean print.     | Week 2 (Stage 1 review) | Parent / Product Owner |
| Does the Tutor State Machine lead to independent transfer rather than hint reliance?                                                    | `HX-003`      | Mastery Engine transition logs                | PRODUCTION         | $\ge 70\%$ of diagnosed misconceptions pass `TRANSFER_CHECK` within 14 days.               | Week 4 (Stage 2 review) | Parent / Product Owner |
| Does AI Protégé Mode improve 7- and 21-day retrieval accuracy?                                                                          | `HX-004`      | Spaced-repetition retention cohort comparison | PRODUCTION         | Higher 7/21-day recall on Protégé-explained concepts vs. un-explained concepts.            | Week 8 (Stage 3 review) | Parent / Product Owner |
| Do custom campaigns and Quick Practice coexist without distracting during solving?                                                      | `HX-005`      | Mode selection logs + child feedback          | TARGET_USER        | Both Quick Practice and Campaign Mode used voluntarily; zero workspace clutter complaints. | Week 6 (Stage 3 review) | Parent / Product Owner |
| Does the Points/Coins economy avoid mistake-farming while sustaining review habits?                                                     | `HX-006`      | Economy transaction & attempt logs            | PRODUCTION         | Zero mistake-farming anomalies; steady spaced-review completion.                           | Week 6 (Stage 3 review) | Parent / Product Owner |

### 8.2 Evidence log

| Date       | Hypothesis ID | Source type | Source / method                                                                                     | Observation or result                                                                                                                                                          | Interpretation (what it means / does not mean)                                                 | Evidence-state change        |
| :--------- | :------------ | :---------- | :-------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- | :--------------------------- |
| 2026-11-25 | `PH-001`      | STAKEHOLDER | Independent architectural & cognitive-science review of PEX v3.0 & **Misfit Theory** brand identity | Architecture, guardrails, state machines, and brand positioning validated as coherent and ready for implementation; empirical child outcomes remain untested until deployment. | Design is ready to build; all behavioral hypotheses remain `UNTESTED` until real family usage. | `UNTESTED` (Baseline locked) |

### 8.3 Evidence Gate

- **Gate decision:** PROCEED
- **Decided by:** Parent / Product Owner
- **Decision date:** 2026-11-25
- **PEX version decided on:** 3.0
- **Decision rationale:** Brand identity (**Misfit Theory** — _"An independent learning movement"_), product philosophy, non-negotiable guardrails, deterministic `SymPy` math verification, element-level OCR gating, and state-machine tutoring contracts are fully specified and independently reviewed. Building for our own four children provides direct, low-risk `TARGET_USER` validation upon Stage 1 deployment.
- **Remaining Hypothesis Delta:** Real-world child engagement, OCR handwriting accuracy on actual school worksheets, and long-term transfer rates across K–10th grade.
- **Next evidence needed:** Stage 1 telemetry and family observation across the first 2 weeks of homework and practice sessions.
- **Unvalidated hypotheses accepted for build (IDs):** `PH-001`, `HX-001`, `HX-002`, `HX-003`, `HX-004`, `HX-005`, `HX-006`

### 8.4 Post-implementation review

- **Review date:** Scheduled 2 weeks post-Stage 1 launch (and Weeks 4, 6, 8 for Stages 2–3)
- **Decision:** CONTINUE TESTING (Pending deployment)
- **Hypotheses validated:** None yet (`UNTESTED`)
- **Hypotheses invalidated or still untested:** `PH-001`, `HX-001`–`HX-006`
- **What we learned:** Pending initial family production telemetry.
- **Atlas amendment needed?** NO
- **If YES, Atlas amendment ID / link:** -

---

## 9. Handoff to the Project Specification

### 9.1 Handoff summary

- **Product Name & Tagline:** **Misfit Theory** — _An independent learning movement._ (_"DON'T JUST ACCEPT IT. FIGURE IT OUT. Question everything. Make mistakes. Find your way."_)
- **Problem Hypothesis:** `PH-001` — Generic ed-tech and unguarded AI chatbots fail K–12 siblings across wide age gaps due to childish/rigid UIs, answer-dumping, sibling comparisons, and lack of longitudinal mastery/transfer tracking.
- **Relevant nested hypotheses:** `HX-001` through `HX-006`.
- **Primary user and goal:** Four siblings (Kindergarten, 4th, 6th, 10th grade) + Parent Admin; goal is independent conceptual mastery, retention, and transfer across subjects.
- **Primary workflow:** Profile & Entry Mode selection $\rightarrow$ Confidence-Gated Homework OCR (or topic selection) $\rightarrow$ Distraction-Free Learning Workspace $\rightarrow$ Typed Deterministic Verification (`SymPy` + validators) $\rightarrow$ State-Machine Socratic Scaffolding $\rightarrow$ Mastery Engine & Adaptive Spaced Repetition update.
- **Expected outcomes and acceptable ranges:** See §2.3 (`Minimum acceptable`, `Target`, `Excellent`, `Guardrail`) and §3 register rows.
- **Guardrails / unacceptable outcomes:** See §1.4 non-goals and §2.3 guardrails (no LLM-only math grading, no unconfirmed OCR tutoring, no sibling leaderboards/pings, no VARK labels, no real-world bribes, no seductive details during solving).
- **Experience decisions to preserve:** `XD-001` through `XD-007`.
- **Prototype:** Direct modular monolith build (`SPEC-001`).
- **Evidence already available:** Peer-reviewed cognitive science alignment + independent specification review (`STAKEHOLDER`).
- **Evidence still needed after implementation:** Live usage telemetry, misconception transfer rates, and OCR accuracy across all four children (`TARGET_USER` / `PRODUCTION`).
- **Known constraints:** Vercel + Neon + Vercel Blob + Python `SymPy` modular monolith; strict child-to-child data isolation; model-agnostic AI adapter layer; staged capability rollout (Stages 1–3).
- **Open questions:** Confirm exact retention window in days for raw uploaded worksheet images in Vercel Blob (defaulting to 30 days unless parent adjusts in `/parent`).

### 9.2 Where this lands in the Atlas specification

| PEX item                                                           | Lands in Atlas                                                       |
| :----------------------------------------------------------------- | :------------------------------------------------------------------- |
| **Product name, manifesto, Problem Hypothesis (§1.1, §1.3, §2.1)** | §1.1 Name, §1.3 Problem, and §1.4 Desired Outcome                    |
| **Unvalidated hypotheses (§3)**                                    | §5.2 Hypotheses Under Evaluation                                     |
| **Actors and systems (§4.4)**                                      | §3 Users / Actors                                                    |
| **Primary workflow and states (§5)**                               | §8 Functional Requirements, §10 Failure/Recovery                     |
| **Experience decisions (§6.3)**                                    | Functional Requirements (§8) and Story "Traces to" fields (§21)      |
| **AI behavior (§6.4)**                                             | §11 Guardrails, §10 Fallback, §15 Feedback Loops                     |
| **Outcome bars and evidence plan (§2.3, §3, §8.1)**                | §15 Outcome Evidence Requirements, §20 Outcome Evaluation phase      |
| **Accessibility or trust needs**                                   | §23 Accessibility, §13 Security / Data                               |
| **Open questions**                                                 | §28 Open Questions                                                   |
| **Version and gate decision**                                      | Atlas front matter `pex_id`, `pex_version`, `pex_gate`; §29 Approval |

### 9.3 Candidate technical implications

- Separate database tables/records for **Assignment Completion**, **Activity Performance**, and **Concept Mastery** so finishing a worksheet never falsely marks a concept `mastered` without transfer evidence.
- Implement a typed verification router in Python/TypeScript supporting numeric equality, symbolic expression equivalence, multi-root solution sets, inequalities, factoring, unit conversions, multiple-choice, and step ordering—never using `eval()`.
- Enforce element-level OCR confidence gating (`problem_number`, `printed_equation`, `handwritten_work`, `critical_symbols`) storing immutable raw OCR separately from child-confirmed edits.
- Enforce idempotency keys on Points/Coins awards and mastery evidence writes so retries never duplicate rewards or state transitions.
- Seed canonical K–12 curriculum concept taxonomy & prerequisites on Day 1 to avoid duplicate/fragmented concept strings across uploaded worksheets.

### 9.4 Handoff check

- [x] The technical spec links back to the relevant Problem, Solution/Experience, and Outcome hypotheses.
- [x] User-visible requirements are traceable to the workflow or experience decisions.
- [x] Failure, uncertainty, approval, and recovery behaviors are represented where they affect the human experience.
- [x] The prototype and its known limitations are linked.
- [x] Unvalidated beliefs are labeled as such (Atlas §5.2).
- [x] Atlas §15 captures the signals needed to evaluate each outcome bar.
- [x] An Outcome Evaluation phase or story exists in Atlas §20 with a date and owner.
- [x] The Atlas technical specification owns implementation requirements and acceptance criteria from this point forward.

---

## 10. Change and Learning Log

| Version / date       | Change                                                                                                                                                                                                                                                                   | Reason or evidence                                                                                                                  | Hypotheses affected          | Decision | Atlas amendment ID (if any) |
| :------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- | :------- | :-------------------------- |
| **1.0 / 2026-11-25** | Initial concept: K–10 adaptive learning app with Socratic tutor, homework scanner, games, and Sparks/Shards currency.                                                                                                                                                    | Initial family discovery & architecture brainstorming.                                                                              | `PH-001`                     | Revise   | -                           |
| **1.5 / 2026-11-25** | Renamed currency to Points & Coins; added custom multi-subject story campaigns; cut VARK labels, sibling leaderboards, real-world bribes, and "seductive details" during solving.                                                                                        | Cognitive science review (Retrieval Practice, Productive Failure, Protégé Effect, Overjustification Effect, Cognitive Load Theory). | `HX-003`, `HX-005`, `HX-006` | Revise   | -                           |
| **2.0 / 2026-11-25** | Added Python `SymPy` typed math verification, element-level OCR confidence gating, deterministic Tutor State Machine, separated Assignment/Performance/Mastery records, 6-layer UI personalization, and cut sibling helper pings; locked 9-category acceptance criteria. | Independent architectural reviews & parent product decisions (full architecture Day 1 with staged capability activation).           | `PH-001`, `HX-001`–`HX-006`  | Revise   | -                           |
| **3.0 / 2026-11-25** | Locked official project identity: **Misfit Theory** (_"An independent learning movement"_) and manifesto (_"DON'T JUST ACCEPT IT. FIGURE IT OUT. Question everything. Make mistakes. Find your way."_), adding `XD-007` positive brand framing guardrails.               | Brand selection & final approval for handoff to technical implementation.                                                           | `PH-001`, `HX-001`           | Proceed  | -                           |
