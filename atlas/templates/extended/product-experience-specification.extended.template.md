# Product Experience Specification

| Field                             | Value                              |
| :-------------------------------- | :--------------------------------- |
| **Status**                        | DRAFT                              |
| **Template version**              | 0.3.1                              |
| **Document version**              | 0.2                                |
| **PEX ID**                        | PEX-###                            |
| **Project**                       |                                    |
| **Owner**                         |                                    |
| **Risk level**                    | MEDIUM (LOW \| MEDIUM \| HIGH)     |
| **Updated at**                    |                                    |
| **Approved by**                   |                                    |
| **Approved at**                   |                                    |
| **Gate decision**                 | PROCEED \| REVISE \| DEFER \| STOP |
| **Atlas technical specification** | Path/link, once it exists          |
| **Atlas version handed off**      |                                    |

---

> This document is the human/product reasoning layer that comes before the Atlas technical specification. It records the problem we believe is worth solving, the experience we currently believe will help, the outcomes we expect, and how we will learn whether we were right.
>
> It is not a full UX deliverable, a replacement for user research, or a technical contract. Use one lightweight spec; scale the depth of evidence and prototyping to the uncertainty and risk of the decision.

### How to use this template

- Start with the top-level Problem Hypothesis. Add nested hypotheses only where they help explain an important belief, decision, risk, or expected outcome. State expected outcomes and acceptable ranges before implementation whenever practical.
- Evidence may be qualitative or quantitative. A prototype, conversation, observation, technical spike, telemetry, usability session, or production behavior can all reduce Hypothesis Delta when they answer a defined question.
- **UNTESTED is a valid and useful status.** A hypothesis being written down, designed for, or implemented does not mean it has been validated.
- Do not omit sections silently. If a section does not apply at this depth, keep its heading and write `N/A - [one-line reason]`.

### Terms used in this template

| Term                   | Meaning                                                                                                                                                                   |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **HD**                 | Hypothesis-Driven (development). The practice of stating beliefs, expected outcomes, and evaluation criteria before building, then letting evidence decide next steps.    |
| **Hypothesis Delta**   | The gap between what we currently believe and what we have evidence for. Evidence that answers a defined question reduces it; it is never reduced just by finishing work. |
| **Value Hypothesis**   | The belief that solving the problem will move a named value or North Star signal within a stated range (see §2.3).                                                        |
| **Guardrail**          | An outcome that must not worsen or occur, regardless of whether the target is met.                                                                                        |
| **PEX**                | Product Experience Specification: the human/product reasoning layer before the Atlas technical specification.                                                             |
| **Evidence Gate**      | A decision point where evidence determines whether to proceed, revise, defer, or stop.                                                                                    |
| **Outcome Evaluation** | The post-implementation review of production evidence against the PEX outcome bars.                                                                                       |

### Depth guide

`risk_level` in the front matter decides how much of this template to complete. When unsure, choose the higher level.

| Risk level | When it applies                                                              | Minimum to complete                                                                                                         |
| :--------- | :--------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| **LOW**    | Easy to reverse, small audience, little harm if wrong                        | §1, §2, §3 (top-level + key nested), §5, §8.3. Other sections N/A unless useful.                                            |
| **MEDIUM** | Meaningful user impact or cost; reversible with effort                       | All sections; prototype may be light; evidence plan may be qualitative.                                                     |
| **HIGH**   | Costly, harmful, or hard to reverse; sensitive data; consequential AI action | All sections at full depth; evidence from target users or equivalent before PROCEED; explicit bias/sampling review in §8.3. |

The normal flow is:

```
Problem Hypothesis
        ->
Nested hypotheses and expected outcomes
        ->
User, context, goal, and primary workflow
        ->
Interactive prototype and experience decisions
        ->
Evidence Gate / handoff to Atlas technical specification
        ->
Implementation and production evidence
        ->
Validate, invalidate, pivot, persevere, or stop
        ->
(if a hypothesis the Atlas spec depends on changes) Atlas amendment (Atlas §30)
```

---

## 1. Decision Overview

### 1.1 Product or initiative

[Name]

### 1.2 Decision this spec supports

[What are we deciding, designing, or preparing to build?]

### 1.3 Objective

[What human or product outcome are we trying to improve?]

### 1.4 Scope for this decision

- **In scope:** [Item]
- **Out of scope / explicit non-goals:** [Item]

### 1.5 Uncertainty and risk

- **Risk level:** LOW | MEDIUM | HIGH (must match front matter)
- [What is still uncertain? What would be costly, harmful, or difficult to reverse if we get it wrong? Use this to decide how much evidence and prototype depth is appropriate.]

### 1.6 Related artifacts

- **Atlas technical specification:** [Link or path, if it exists]
- **Prototype:** [Link or path, if it exists]
- **Other relevant material:** [Link or path]

---

## 2. Problem Hypothesis and Expected Outcome

### 2.1 Problem Hypothesis

Use the HD form where it fits:

> We believe [target user] experiences [specific pain/problem] when trying to [goal], because [suspected root cause].

[Write the current belief. Do not present it as a fact merely because it is written here.]

- **Hypothesis ID:** PH-001
- **Work state / Evidence state:** see the §3 register row for PH-001 (the register is the single place status is kept).
- **Parent:** -

### 2.2 What we currently know

- **Observed or reported:** [Evidence already available]
- **Assumed or inferred:** [Belief that still needs support]
- **What could make this problem smaller, different, or wrong:** [Disconfirming possibility]

### 2.3 Expected outcome (single source of truth for top-level outcome bars)

If the problem is real and the experience helps, we expect:
[Observable change in user behavior, user result, product value, or system outcome.]

| Outcome level                | Expected result                          | How it will be recognized |
| :--------------------------- | :--------------------------------------- | :------------------------ |
| **Minimum acceptable**       | [The lowest result worth continuing for] | [Signal or evidence]      |
| **Target**                   | [The result we are aiming for]           | [Signal or evidence]      |
| **Excellent**                | [A materially better result]             | [Signal or evidence]      |
| **Guardrail / unacceptable** | [What must not worsen or occur]          | [Signal or evidence]      |

- **Evaluation timing:** [During prototype / before implementation / early production / after sufficient usage / other]
- **Owner:** [Person or role]

When useful, express the product value explicitly:

> If we solve [problem] for [target user], [value or North Star signal] will improve by [target or acceptable range], without violating [guardrail].

This is the HD Value Hypothesis. It may remain UNTESTED until production evidence is available.

Ranges can be qualitative, quantitative, or binary. If a number is unknown, say so; do not create false precision.

**Where bars live (to prevent drift):**

- Top-level outcome bars (minimum / target / excellent / guardrail) live here, once.
- Bars for nested hypotheses live in their §3 register row (the "Expected outcome or signal" cell).
- §8.1 and §9.1 reference these by ID. §8.1 may add a method-specific bar (for example, "4 of 5 participants finish unaided") but must not restate or alter an outcome bar. If a bar changes, change it here or in §3 and log it in §10.

---

## 3. Hypothesis Register

Use this register for the top-level problem and any nested beliefs that materially affect the product decision. A hypothesis may be about the problem, user, workflow, experience, AI behavior, value, solution, outcome, or guardrail.

Every hypothesis should describe a belief that could later be supported, invalidated, or left untested. Use the Parent column to show the hierarchy. For medium- or high-risk work, use the expected outcome cell to record Minimum, Target, Guardrail, and Evaluation signal; for low-risk work, a clear qualitative signal is sufficient.

Status is tracked on two separate axes so that work completed is never confused with evidence gained:

| ID         | Parent | Type            | Hypothesis      | Expected outcome or signal | Evidence / evaluation timing | Work state | Evidence state |
| :--------- | :----- | :-------------- | :-------------- | :------------------------- | :--------------------------- | :--------- | :------------- |
| **PH-001** | -      | Problem         | [We believe...] | [If true, we expect...]    | [Evidence and when]          | PROPOSED   | UNTESTED       |
| **HX-001** | PH-001 | User            | [We believe...] | [Signal]                   | [Evidence and when]          | PROPOSED   | UNTESTED       |
| **HX-002** | PH-001 | Workflow        | [We believe...] | [Signal]                   | [Evidence and when]          | PROPOSED   | UNTESTED       |
| **HX-003** | HX-002 | Experience      | [We believe...] | [Signal]                   | [Evidence and when]          | DESIGNED   | UNTESTED       |
| **HX-004** | HX-003 | AI / Solution   | [We believe...] | [Signal]                   | [Evidence and when]          | DESIGNED   | UNTESTED       |
| **HX-005** | PH-001 | Outcome / Value | [We believe...] | [Minimum / target]         | [Evidence and when]          | PROPOSED   | UNTESTED       |

### 3.1 Work state (what has been done)

- **PROPOSED** - stated as a belief; no experience or solution built for it yet.
- **DESIGNED** - the experience or solution has been designed (for example, prototyped) to test or address it.
- **IMPLEMENTED** - the solution exists in the product.
- **RETIRED** - dropped, replaced, or folded into another hypothesis (record why in §10).

### 3.2 Evidence state (what we have learned)

- **UNTESTED** - no evidence yet, or evaluation intentionally deferred. Not the same as validated, and not a failure.
- **SUPPORTED** - current evidence supports the belief, but the relevant outcome is not yet demonstrated.
- **TESTING** - an evaluation is in progress or evidence is being collected.
- **VALIDATED** - evidence meets the stated validation bar for this context.
- **INVALIDATED** - evidence conflicts with the hypothesis or misses the agreed bar.

Work state describes effort completed. Evidence state describes what the evidence says. A hypothesis can be IMPLEMENTED and UNTESTED, or DESIGNED and INVALIDATED. Never use one axis as a substitute for the other. Only the Evidence state column may say VALIDATED.

---

## 4. User, Context, and Goal

### 4.1 Primary user

[Who has the problem or must accomplish the task?]

### 4.2 User context

[When, where, under what constraints, and with what information or pressure does this occur?]

### 4.3 User goal

[What is the user actually trying to accomplish?]

### 4.4 Other people or systems involved

| Actor or system | Relationship to the user goal | Important constraint | Atlas §3 actor / access (when known)   |
| :-------------- | :---------------------------- | :------------------- | :------------------------------------- |
| [Actor/system]  | [Relationship]                | [Constraint]         | [Actor name and Read/Write/Admin/None] |

### 4.5 User-level definition of done

[What should the user be able to understand, decide, complete, or trust when the workflow is successful?]

---

## 5. Primary Workflow

Keep this to the smallest useful flow. Add detail when uncertainty or risk requires it.

```
[Trigger or starting condition]
        ->
[User understands / finds something]
        ->
[User makes a decision]
        ->
[System or user takes an action]
        ->
[User sees or confirms the outcome]
```

| Step  | User intent or action | System response | Important decision, risk, or signal |
| :---- | :-------------------- | :-------------- | :---------------------------------- |
| **1** | [Action]              | [Response]      | [Decision / risk / signal]          |
| **2** | [Action]              | [Response]      | [Decision / risk / signal]          |
| **3** | [Action]              | [Response]      | [Decision / risk / signal]          |
| **4** | [Action]              | [Response]      | [Decision / risk / signal]          |

_Important states to represent:_ [Loading, empty, error, pending, AI uncertainty, approval, success, recovery, or other states that affect the human decision]

---

## 6. Experience Direction

### 6.1 Solution / Experience Hypothesis

We believe [experience or solution approach] will help [user] achieve [goal] and produce [behavior or outcome signal].

_Hypothesis IDs addressed:_ [HX-###] _(Work and evidence state are kept in the §3 register.)_

### 6.2 Experience principles

Use only the principles that matter for this product.

- [Example: Make the next appropriate action clear.]
- [Example: Show evidence before consequential recommendations.]
- [Example: Keep human authority and approval visible.]
- [Example: Prefer clarity over density.]

### 6.3 Key experience decisions

Record decisions that shape the experience or constrain the technical implementation.

| ID         | Decision   | Rationale | Hypothesis supported | Alternative considered / consequence |
| :--------- | :--------- | :-------- | :------------------- | :----------------------------------- |
| **XD-001** | [Decision] | [Why]     | [HX-###]             | [Alternative or consequence]         |
| **XD-002** | [Decision] | [Why]     | [HX-###]             | [Alternative or consequence]         |

### 6.4 AI behavior, if applicable

These answers become inputs to Atlas §11 (Guardrails), §10 (Failure/Fallback) and §15 (Feedback Loops). Keep them consistent with those sections at handoff.

- **Where AI appears:** [Context]
- **What the user must understand about its output:** [Meaning and limits]
- **Evidence, confidence, or uncertainty shown to the user:** [How]
- **What requires human review or approval:** [Action]
- **What happens when AI is unavailable, wrong, or low-confidence:** [Fallback]

_If not applicable, write: N/A - no generative or agentic behavior._

---

## 7. Interactive Prototype

The prototype is an inspectable learning artifact, not production code. An AI chat may generate standalone HTML, a small local app, or another easy-to-open format. No Figma or formal design system is required. Implementers must not treat the prototype as a source of production code or as a complete behavioral contract; the Atlas spec is the contract.

### 7.1 Prototype purpose

[Which hypothesis, workflow, or decision is this prototype meant to explore?]

### 7.2 Prototype scope

- **Critical path demonstrated:** [Path]
- **Interactions to try:** [Interactions]
- **States included:** [States]
- **Deliberately omitted:** [Scope boundary]
- **Known limitations / what this prototype cannot tell us:** [Limits]

### 7.3 Prototype record

- **Format:** HTML | local app | paper / static mock | other
- **Status:** DRAFT | ITERATING | READY_FOR_HANDOFF
- **Location:** [Link or path]
- **Last reviewed:** [Date]
- **Reviewed by:** [Person]

### 7.4 Chat iteration loop

1. Ask the AI chat to generate an inspectable prototype for the primary workflow and named hypotheses.
2. Open and use it as a human would; note confusion, missing states, and decisions that feel wrong.
3. Ask the AI chat to revise specific observations, preserving what works.
4. Repeat until the experience is clear enough to hand off or until the hypothesis is changed.
5. Keep each meaningful prototype version (or the prompt that produced it) so a change can be traced to an observation.

_Using the prototype yourself is a design activity. It is weak evidence about whether target users share your reaction. Record who reviewed it in the §8.2 Source type column so the evidence is weighted honestly._

**Prototype observations and changes:**

| Iteration | Observation        | Change made | Hypothesis or decision affected |
| :-------- | :----------------- | :---------- | :------------------------------ |
| **1**     | [What was learned] | [Change]    | [HX/XD ID]                      |

---

## 8. Evidence and Validation Plan

Evidence should answer a question. Record what was learned, not just that an activity was completed.

### 8.1 Planned evidence

| Question              | Hypothesis ID | Method                                    | Source type needed                                     | Method-specific pass bar (outcome bars live in §2.3 / §3) | When evaluated | Owner   |
| :-------------------- | :------------ | :---------------------------------------- | :----------------------------------------------------- | :-------------------------------------------------------- | :------------- | :------ |
| [What must we learn?] | [HX-###]      | [Prototype, observation, telemetry, etc.] | [SELF / TEAM / STAKEHOLDER / TARGET_USER / PRODUCTION] | [Bar]                                                     | [Timing]       | [Owner] |

### 8.2 Evidence log

| Date   | Hypothesis ID | Source type                                          | Source / method | Observation or result | Interpretation (what it means / does not mean) | Evidence-state change |
| :----- | :------------ | :--------------------------------------------------- | :-------------- | :-------------------- | :--------------------------------------------- | :-------------------- |
| [Date] | [HX-###]      | SELF / TEAM / STAKEHOLDER / TARGET_USER / PRODUCTION | [Source]        | [What happened]       | [Interpretation]                               | [Change]              |

_Source types: SELF (the author using their own prototype), TEAM (colleagues), STAKEHOLDER (sponsors or domain experts who are not the user), TARGET_USER (people who match §4.1), PRODUCTION (observed real use). A hypothesis about user behavior should not reach VALIDATED on SELF, TEAM, or STAKEHOLDER evidence alone._

### 8.3 Evidence Gate

Before moving to the next decision, ask:

- Can we explain who has the problem, what they are trying to do, and why the current situation fails?
- Are the important nested hypotheses explicit rather than hidden in the design?
- Are expected outcomes, acceptable ranges, and guardrails stated before build?
- Is the proposed experience the smallest useful experiment for the uncertainty?
- Does the evidence support proceeding, revising, narrowing, or stopping?
- Have we considered what would make us wrong and any obvious bias or sampling risk?
- Is the evidence source type appropriate for the risk level (see Depth guide)?

- **Gate decision:** PROCEED | REVISE | DEFER | STOP
- **Decided by:** [Name / role]
- **Decision date:** [Date]
- **PEX version decided on:** [Version]
- **Decision rationale:** [Why]
- **Remaining Hypothesis Delta:** [What is still unknown]
- **Next evidence needed:** [What would reduce it]
- **Unvalidated hypotheses accepted for build (IDs):** [HX-###, ...]

**How gate decisions map to front-matter status:**

| Gate decision               | Resulting status | Meaning                                                                                                                |
| :-------------------------- | :--------------- | :--------------------------------------------------------------------------------------------------------------------- |
| **PROCEED**                 | APPROVED         | Atlas specification may be drafted or approved against this version.                                                   |
| **REVISE**                  | DRAFT            | Rework this spec and re-run the gate.                                                                                  |
| **DEFER**                   | BLOCKED          | Cannot proceed until a named dependency, decision, or evidence arrives; record it in "Next evidence needed."           |
| **STOP**                    | STOPPED          | Do not build. Record what was learned in §10.                                                                          |
| **(change after approval)** | AMENDED          | An approved version was changed; increment version, log in §10, and re-run the gate if outcomes or guardrails changed. |

_An Atlas specification must not be approved for product, real-data pilot, or production use against a PEX whose current gate decision is not `PROCEED`. A human may authorize a bounded `SYNTHETIC_ENGINEERING_ONLY` scope only when the PEX explicitly authorizes that work and its gate is not `STOP`. In that case, keep the Atlas `Status` field within its ordinary status vocabulary and record `Approval scope: SYNTHETIC_ENGINEERING_ONLY` separately; do not invent an `AMENDED` Atlas status. Retain and display the actual PEX gate, name the allowed synthetic scope, prohibit real-data/pilot/production use, and record the human authorization. This is not product approval and does not change the PEX gate. A PEX gate of `STOP` prohibits all build activity. See Atlas §29._

### 8.4 Post-implementation review

Evaluate production outcomes at the planned time, not only immediately after launch. Consider adoption, retention, qualitative feedback, non-adopters, guardrails, and segment differences where relevant.

- **Review date:** [Date]
- **Decision:** PERSEVERE | PIVOT | STOP | CONTINUE TESTING
- **Hypotheses validated:** [IDs]
- **Hypotheses invalidated or still untested:** [IDs]
- **What we learned:** [Summary]
- **Atlas amendment needed?** YES | NO
- **If YES, Atlas amendment ID / link:** [ID]

_Amendment trigger. If any hypothesis marked in Atlas §5.2 or in the Atlas Acceptance Matrix becomes INVALIDATED in a way that affects approved requirements, scope, guardrails, or system behavior, or the decision is PIVOT or STOP, the owner must open an Atlas amendment review (Atlas §30). Invalidation is a learning event, not a SPEC_DEFECT, but it can still make approved requirements wrong._

---

## 9. Handoff to the Project Specification

The Atlas technical specification turns the human/product reasoning above into an executable system contract. Do not copy uncertainty into technical requirements as if it were settled fact; preserve the relevant hypothesis links and open questions.

### 9.1 Handoff summary

- **Problem Hypothesis:** [PH-### and statement]
- **Relevant nested hypotheses:** [HX IDs]
- **Primary user and goal:** [Summary]
- **Primary workflow:** [Summary or link]
- **Expected outcomes and acceptable ranges:** [Reference §2.3 and §3 rows; do not restate]
- **Guardrails / unacceptable outcomes:** [Reference §2.3]
- **Experience decisions to preserve:** [XD IDs and summary]
- **Prototype:** [Link or path, with known limitations from §7.2]
- **Evidence already available:** [Summary with source types]
- **Evidence still needed after implementation:** [Summary]
- **Known constraints:** [Summary]
- **Open questions:** [Summary; mark which are blocking]

### 9.2 Where this lands in the Atlas specification

Use this map so each PEX item has a designated home. Atlas section numbers refer to Atlas template v0.3.

| PEX item                                            | Lands in Atlas                                                                     |
| :-------------------------------------------------- | :--------------------------------------------------------------------------------- |
| **Problem Hypothesis, objective (§1.3, §2.1)**      | §1.3 Problem and §1.4 Desired Outcome (summarize and link; do not restate as fact) |
| **Unvalidated hypotheses (§3)**                     | §5.2 Hypotheses Under Evaluation                                                   |
| **Actors and systems (§4.4)**                       | §3 Users / Actors                                                                  |
| **Primary workflow and states (§5)**                | §8 Functional Requirements, §10 Failure/Recovery                                   |
| **Experience decisions (§6.3)**                     | Functional Requirements and Story "Traces to" fields                               |
| **AI behavior (§6.4)**                              | §11 Guardrails, §10 Fallback, §15 Feedback Loops                                   |
| **Outcome bars and evidence plan (§2.3, §3, §8.1)** | §15 Outcome Evidence Requirements, §20 final Outcome Evaluation phase              |
| **Accessibility or trust needs**                    | §23 Accessibility, §13 Security / Data                                             |
| **Open questions**                                  | §28 Open Questions                                                                 |
| **Version and gate decision**                       | Atlas front matter pex_id, pex_version, pex_gate; §29 Approval                     |

### 9.3 Candidate technical implications

These are inputs to the Atlas spec, not yet approved technical requirements.

- [Potential functional requirement]
- [Potential failure, recovery, or guardrail behavior]
- [Potential telemetry or evidence requirement]
- [Potential accessibility or trust requirement]

### 9.4 Handoff check

- [ ] The technical spec links back to the relevant Problem, Solution/Experience, and Outcome hypotheses (Atlas front matter, §5.2, §15, §21 "Traces to", §27).
- [ ] User-visible requirements are traceable to the workflow or experience decisions.
- [ ] Failure, uncertainty, approval, and recovery behaviors are represented where they affect the human experience.
- [ ] The prototype and its known limitations are linked.
- [ ] Unvalidated beliefs are labeled as such (Atlas §5.2).
- [ ] Atlas §15 captures the signals needed to evaluate each outcome bar.
- [ ] An Outcome Evaluation phase or story exists in Atlas §20 with a date and owner.
- [ ] The Atlas technical specification owns implementation requirements and acceptance criteria from this point forward.

---

## 10. Change and Learning Log

Use this short log when evidence changes the problem, experience, scope, or next step.

| Version / date   | Change   | Reason or evidence | Hypotheses affected | Decision                          | Atlas amendment ID (if any) |
| :--------------- | :------- | :----------------- | :------------------ | :-------------------------------- | :-------------------------- |
| [Version / date] | [Change] | [Reason]           | [IDs]               | [Proceed / revise / pivot / stop] | [ID or -]                   |

---

## Product Experience Principle

State the belief before building, state the expected outcome before implementation, and let evidence determine what happens next.

The Product Experience Specification is complete enough when the team can explain:

- what human problem it believes is worth solving;
- which nested hypotheses shape the proposed experience;
- what outcome would count as acceptable, targeted, or unacceptable;
- how a user would accomplish the primary goal;
- what can be inspected and iterated in a lightweight prototype; and
- what the Atlas technical specification must preserve, build, measure, and leave open.

Do not confuse a completed document, prototype, or implementation with a validated hypothesis. Validation is an evidence-based conclusion, and some hypotheses may remain UNTESTED until real production use.
