# Atlas Project Specification

| Field                                | Value                                                                                                                        |
| :----------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| **Status**                           | DRAFT                                                                                                                        |
| **Template version**                 | 0.3.1                                                                                                                        |
| **Document version**                 | 0.2                                                                                                                          |
| **Project**                          |                                                                                                                              |
| **Owner**                            |                                                                                                                              |
| **Approved by**                      |                                                                                                                              |
| **Approved at**                      |                                                                                                                              |
| **PEX ID**                           | PEX-### or N/A                                                                                                               |
| **Product Experience Specification** | Link/path                                                                                                                    |
| **PEX version**                      | Version approved against                                                                                                     |
| **PEX gate**                         | Decision/date; must be PROCEED for product/pilot/production approval; see §29 for the narrow synthetic-engineering exception |

---

> This document defines what must be true for the project to be considered correct. It does not define which model, IDE, agent runtime, or implementation technique must be used.
>
> Every requirement-bearing section in this template must be traceable to a Story, an Acceptance Criterion, and a row in the Acceptance Matrix (§27). This applies to all of: §8 Functional Requirements, §9 Invariants, §10 Failure/Recovery, §11 Guardrails, §12 Memory, §13 Security/Data, §14 Performance/Reliability, §15 Observability, §16 Integrations, §17 Portability, §22 Evals, and §23 Non-Functional Requirements, wherever they apply. A section with no corresponding story is a documented intention, not an enforced requirement — it will not get built. See §26 Definition of Done and §27 Acceptance Matrix.
>
> **Done is not validated.** This contract defines when the system is built correctly. Whether the product beliefs behind it turn out to be true is tracked in the Product Experience Specification (PEX) and evaluated through §15 Outcome Evidence Requirements and the Outcome Evaluation phase (§20).
>
> Sections that do not apply must be kept and marked `N/A — [reason]`. Do not omit them silently.

---

## 1. Project Overview

### 1.1 Name

[Project name]

### 1.2 Objective

[What are we building and why?]

### 1.3 Problem

- **Source:** Product Experience Specification [PEX-###, version]
- **Problem Hypothesis:** [PH-###]
- **Evidence state (as of approval):** [UNTESTED | SUPPORTED | TESTING | VALIDATED | INVALIDATED]

[Summarize the problem in one short paragraph and link to the PEX. Do not restate a hypothesis as established fact; if it is not VALIDATED, say so. If there is no PEX, write the problem directly and state PEX: N/A.]

### 1.4 Desired Outcome

[What must be true when the project is complete? This is the build outcome. Product outcomes that depend on user behavior belong in §15 Outcome Evidence Requirements, not here, because they cannot be verified at build time.]

---

## 2. Glossary

Define domain-specific or ambiguous terms used elsewhere in this spec. If a term could plausibly be interpreted two ways, it belongs here.

| Term                   | Definition                                                                                                    |
| :--------------------- | :------------------------------------------------------------------------------------------------------------ |
| **PEX**                | Product Experience Specification: the human/product reasoning layer before the Atlas technical specification. |
| **Evidence Gate**      | A decision point where evidence determines whether to proceed, revise, defer, or stop.                        |
| **Outcome Evaluation** | The post-implementation review of production evidence against the PEX outcome bars.                           |

---

## 3. Users / Actors

| Actor   | Role   | Needs / Responsibilities | Access Level                  | PEX reference          |
| :------ | :----- | :----------------------- | :---------------------------- | :--------------------- |
| [Actor] | [Role] | [Needs]                  | [Read / Write / Admin / None] | [PEX §4.4 actor, or -] |

_The Access Level column is the source of truth for §13 Authorization. Authorization requirements should reference this table rather than re-deriving it._

---

## 4. Scope

### 4.1 In Scope

- [Item]

### 4.2 Out of Scope

- [Item]

### 4.3 Explicit Non-Goals

- [Item]

---

## 5. Assumptions and Hypotheses

This section has two parts because they are treated differently when they turn out to be false.

### 5.1 Verifiable Assumptions

Assumptions the spec relies on that can be checked during implementation (for example, "the upstream API supports pagination"). If one turns out to be false, it is a `SPEC_DEFECT` (§30), not a silent workaround.

| Assumption   | Confidence        | Impact if Wrong |
| :----------- | :---------------- | :-------------- |
| [Assumption] | [Low/Medium/High] | [Impact]        |

### 5.2 Hypotheses Under Evaluation

Product or user beliefs from the PEX that the build depends on but that cannot be verified by building. If one is later invalidated, that is learning, not a `SPEC_DEFECT`. It does, however, trigger an amendment review under §30 trigger B.

| Hypothesis ID | Belief (one line) | Evidence state at approval                   | Impact if invalidated                | Evaluated by (Story / AC)                                   |
| :------------ | :---------------- | :------------------------------------------- | :----------------------------------- | :---------------------------------------------------------- |
| [HX-###]      | [We believe...]   | [UNTESTED / SUPPORTED / TESTING / VALIDATED] | [Which FRs / stories would be wrong] | [Story X.Y / AC-X.Y.Z, usually an Outcome Evaluation story] |

_If there is no PEX, write N/A — no product hypotheses recorded._

---

## 6. Inputs

Define the information, data, files, events, or external systems the solution receives.

| Input   | Source   | Format   | Required? | Constraints   |
| :------ | :------- | :------- | :-------- | :------------ |
| [Input] | [Source] | [Format] | Yes/No    | [Constraints] |

---

## 7. Outputs

Define the observable outputs the system must produce.

| Output   | Consumer   | Format   | Required Behavior |
| :------- | :--------- | :------- | :---------------- |
| [Output] | [Consumer] | [Format] | [Behavior]        |

---

## 8. Functional Requirements

### FR-001 — [Requirement]

- **Traces to:** [PEX hypothesis / experience decision IDs (HX-###, XD-###), or "-" if none]
- **Requirement:** [What the system must do.]
- **Behavior:** [Expected behavior.]
- **Failure behavior:** [See §10 for general failure/error handling rules. Only document behavior here if it is specific to this requirement and not already covered by §10.]

### FR-002 — [Requirement]

- **Traces to:** [HX-### / XD-### or "-"]
- **Requirement:** [What the system must do.]
- **Behavior:** [Expected behavior.]
- **Failure behavior:** [See §10, unless FR-specific.]

---

## 9. Behavioral Rules / Invariants

These are rules that must remain true regardless of implementation.

- **INV-001:** [Invariant]
- **INV-002:** [Invariant]

_Examples:_

- A failed external operation must not be represented as a successful local state.
- A user without permission must not be able to perform the protected operation.
- A retry must not create duplicate side effects.
- Required data must not be silently discarded.

---

## 10. Failure, Recovery, and Fallback Behavior

This section is the single source of truth for failure/error/retry behavior. Other sections (FRs, NFRs) should reference it rather than duplicating it. Each failure row below must be covered by at least one story acceptance criterion and an Acceptance Matrix row (§27).

| Failure   | Detection      | Required Response | Recovery   | User/System State |
| :-------- | :------------- | :---------------- | :--------- | :---------------- |
| [Failure] | [How detected] | [Response]        | [Recovery] | [State]           |

### Explicit Failure States

- `[STATE_1]`
- `[STATE_2]`
- `[STATE_3]`

### Error Taxonomy

Categorize errors and define a distinct handling rule per category. Do not leave categories as "handle generically" unless that is a deliberate decision.

| Category                   | Examples                                      | Required Handling                                    |
| :------------------------- | :-------------------------------------------- | :--------------------------------------------------- |
| **User input error**       | Malformed request, validation failure         | [Handling]                                           |
| **Transient / network**    | Timeout, connection reset, rate limit         | [Handling — retry policy, backoff]                   |
| **Upstream / integration** | Third-party API failure or degraded response  | [Handling — fallback per Fallback Rules below]       |
| **System / internal**      | Unhandled exception, resource exhaustion      | [Handling]                                           |
| **Security**               | Auth failure, permission violation, tampering | [Handling — must not leak detail to caller; see §13] |

### Fallback Rules

[What happens when the preferred path is unavailable?]

### Retry Rules

[What may be retried? Under what conditions? Max attempts, backoff strategy.]

### Idempotency Requirements

[What operations must be safe to repeat?]

---

## 11. Guardrails

Applies only if this system includes generative or agentic (LLM/tool-using) components. If not applicable, state `N/A — no generative/agentic components` and move on. Do not omit this section silently. If a PEX exists, reconcile this section with PEX §6.4.

- **Content Boundaries:** [What outputs are disallowed? What must be filtered or refused?]
- **Tool-Use Permissions:** [If the system includes an agent that can call tools/take actions: which tools, what scope, what requires human approval before executing.]
- **Escalation on Low Confidence / Uncertainty:** [What must happen when the model/agent is uncertain — defer to human, refuse, flag?]
- **Autonomous Action Limits:** [Rate limits, blast-radius limits, or approval gates on actions the system can take without a human in the loop.]

---

## 12. Memory

Applies only if this system maintains state across turns, sessions, or users. If not applicable, state `N/A — stateless` and move on.

- **Short-Term / Session Memory:** [What must be retained within a session? Scope, size limits, expiry on session end.]
- **Long-Term / Persisted Memory:** [What must be persisted across sessions? Storage location (abstracted, not vendor-specific — see §17 Portability Requirements), retention period, invalidation rules, and what triggers an update vs. a fresh write.]
- **Scope and Isolation:** [Must memory be isolated per user/tenant? What must never leak across boundaries?]

---

## 13. Security / Data Requirements

Each requirement here must map to a story AC and a matrix row (§27).

- **Authentication:** [Requirements]
- **Authorization:** [Requirements — reference §3 Access Levels]
- **Data Protection:** [Requirements]
- **Secrets:** [Requirements]
- **Audit / Traceability:** [Requirements]
- **Privacy / Compliance:** [Requirements]

---

## 14. Performance / Reliability Requirements

Only include measurable requirements that matter. Each row must map to a story AC and a matrix row (§27) naming how it is measured.

| Requirement       | Target   | Measurement   |
| :---------------- | :------- | :------------ |
| **Response time** | [target] | [measurement] |
| **Throughput**    | [target] | [measurement] |
| **Availability**  | [target] | [measurement] |
| **Recovery**      | [target] | [measurement] |

---

## 15. Observability & Telemetry

Describe what must be observable and measurable — not which tool provides it (that belongs in the tooling profile, §25).

### System Observability

[What must be logged/traced for every request or job? Minimum fields — e.g. request ID, timestamp, latency, error class, actor. What must a human be able to answer from logs alone during an incident, without reading code?]

### Product Telemetry

[What usage signals must be captured? What defines a meaningful event for this system?]

### Outcome Evidence Requirements

Defines the signals the system must capture so the PEX outcome bars can be evaluated after release. The bars themselves are owned by the PEX (§2.3 and §3); copy by reference, do not redefine them here. Building the instrumentation is verifiable now; whether the bar is met is evaluated later in the Outcome Evaluation phase (§20).

| Hypothesis ID | Signal / event the system must capture | Bar (reference PEX §2.3 / §3) | Segments needed                              | Evaluation timing | Story / AC             |
| :------------ | :------------------------------------- | :---------------------------- | :------------------------------------------- | :---------------- | :--------------------- |
| [HX-###]      | [Event or measure]                     | [PEX reference]               | [e.g. new vs. returning users, non-adopters] | [When]            | [Story X.Y / AC-X.Y.Z] |

_If there is no PEX or no outcome to evaluate, write N/A — [reason]._

### Feedback Loops

[How are corrections, ratings, or failure signals from users/operators captured and routed back to whoever owns quality for this system? This is the mechanism that lets the system — or its owners — improve over time.]

---

## 16. Integration Requirements

| Integration | Purpose   | Required Behavior | Failure Behavior                      |
| :---------- | :-------- | :---------------- | :------------------------------------ |
| [System]    | [Purpose] | [Behavior]        | [See §10 unless integration-specific] |

---

## 17. Constraints

- **Technical:** [Constraint]
- **Business:** [Constraint]
- **Regulatory / Security:** [Constraint]
- **Operational:** [Constraint]
- **Budget / Time:** [Constraint]

### Portability Requirements

These make the "model/provider/IDE-agnostic" principle enforceable rather than aspirational. They are structural requirements adopted by explicit contract (which the Specification Principle permits). They are defaults: delete or adjust any that do not fit the project, and record why. Each retained item needs a verification method and a story AC.

| Portability requirement                                                                                                                    | Verification method                                                |
| :----------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| All LLM/model calls go through an abstraction/adapter layer — no provider SDK called directly from business logic.                         | [e.g. dependency/import rule check or code review checklist in AC] |
| All database access goes through a data-access layer — no vendor-specific query syntax or client leaking outside it.                       | [method]                                                           |
| Deployment configuration is environment-variable / config-driven — no hardcoded host, region, or provider assumptions in application code. | [method]                                                           |
| [Add project-specific portability constraint]                                                                                              | [method]                                                           |

---

## 18. Dependencies

| Dependency   | Type                | Required For  | Risk   |
| :----------- | :------------------ | :------------ | :----- |
| [Dependency] | [Internal/External] | [Story/Phase] | [Risk] |

---

## 19. Risks

- **Risk Levels:** LOW | MEDIUM | HIGH

### RISK-001

- **Description:** [Risk]
- **Impact:** [Impact]
- **Likelihood:** [Low/Medium/High]
- **Mitigation:** [Mitigation]
- **Verification:** [How mitigation is verified]

---

## 20. Phases

Each phase must have a clear purpose and explicit exit condition.

### Phase 1 — [Name]

- **Objective:** [Objective]
- **Risk:** LOW | MEDIUM | HIGH
- **Stories:**
  - [Story ID] — [Title]
  - [Story ID] — [Title]
- **Exit Conditions:**
  - [Condition]
  - [Condition]

### Phase 2 — [Name]

- **Objective:** [Objective]
- **Risk:** LOW | MEDIUM | HIGH
- **Stories:**
  - [Story ID] — [Title]
  - [Story ID] — [Title]
- **Exit Conditions:**
  - [Condition]
  - [Condition]

### Phase N — Outcome Evaluation

_Applies if the spec lists any hypothesis in §5.2 or any row in §15 Outcome Evidence Requirements. Otherwise write N/A — no outcome evaluation required._

- **Objective:** Evaluate production outcomes against the PEX bars at the planned time and record the PEX §8.4 post-implementation decision.
- **Risk:** LOW | MEDIUM | HIGH
- **Stories:**
  - [Story ID] — Evaluate outcome evidence for [HX-###] on [date] (owner: [name])
- **Exit Conditions:**
  - Evidence has been collected for each §15 Outcome Evidence row and recorded in the PEX evidence log (PEX §8.2).
  - A PEX §8.4 decision (PERSEVERE / PIVOT / STOP / CONTINUE TESTING) is recorded.
  - If any §5.2 hypothesis is INVALIDATED in a way that affects approved requirements, scope, guardrails, or system behavior, or the decision is PIVOT or STOP, an amendment review (§30 trigger B) has been opened.

---

## 21. Stories

Each story should be small enough to implement and verify independently.

Every applicable cross-cutting section (§10 Failure/Error, §11 Guardrails, §12 Memory, §13 Security, §14 Performance, §15 Observability, §16 Integration, §22 Evals, §23 Non-Functional) that materially applies to a story must have at least one corresponding acceptance criterion in that story. A cross-cutting requirement with no story/AC referencing it will not get built — do not rely on the section header alone.

### Story 1.1 — [Title]

- **Objective:** [What this story accomplishes.]
- **Risk:** LOW | MEDIUM | HIGH
- **Traces to:** [FR / INV IDs from this spec; PEX hypothesis and experience decision IDs (HX-###, XD-###), or "-" if none]
- **Dependencies:** [Story / dependency]
- **Scope:** [Expected components/files/interfaces.]
- **UX Design:** REQUIRED | NOT_REQUIRED
- **Design Handoff / Not-Required Rationale:** [Atlas writes the design file to `atlas-run/design/<story>.md`; when NOT_REQUIRED, give the rationale]
- **Cross-Cutting Requirements Touched:** [List which of §10 / §11 / §12 / §13 / §14 / §15 / §16 / §22 / §23 apply to this story, if any. State "None" if genuinely not applicable.]
- **Acceptance Criteria:**
  - **AC-1.1.1:** [Observable condition that must be true.]
    - _Verification:_ [How this can be proven.]
  - **AC-1.1.2:** [Observable condition that must be true.]
    - _Verification:_ [How this can be proven.]
- **Rejection / Boundary Conditions:**
  - [Invalid input or behavior that must be rejected]
  - [Boundary condition]
- **Failure Behavior:** [What happens when the story cannot complete successfully — reference §10.]

---

## 22. Testing & Evals Strategy

### Testing Strategy

Define what "verified" means for this project — not the commands (those live in the tooling profile, §25), but the expectations.

| Test Type                      | Required? | Coverage Expectation | Applies To |
| :----------------------------- | :-------- | :------------------- | :--------- |
| **Unit**                       | Yes/No    | [expectation]        | [scope]    |
| **Integration**                | Yes/No    | [expectation]        | [scope]    |
| **End-to-end**                 | Yes/No    | [expectation]        | [scope]    |
| **Security / dependency scan** | Yes/No    | [expectation]        | [scope]    |

### Evals

Applies if this system includes generative or agentic components. Distinct from functional testing above: evals judge output quality, not just correctness of code execution. Both are distinct from outcome evaluation (§15, §20), which judges whether the product belief held in real use.

| Eval        | What It Measures      | Pass Bar    | Golden Set / Rubric Source      |
| :---------- | :-------------------- | :---------- | :------------------------------ |
| [Eval name] | [What's being judged] | [Threshold] | [Where the reference set lives] |

_Re-run trigger: evals must be re-run — and results recorded — on any change to prompt, model, or model version, before merge. A passing eval result tied to a prior model/prompt version does not carry forward._

---

## 23. Non-Functional Requirements

Only include requirements that are actually relevant. Do not restate §14 Reliability here — reference it instead. Each requirement must map to a story AC and a matrix row (§27).

- **Maintainability:** [Requirement]
- **Accessibility:** [Requirement]
- **Scalability:** [Requirement]

---

## 24. Domain Standards

List standards that apply to this project.

- [standard]
- [standard]

_Examples:_

- MCP Builder Standard
- Organization security standard
- API standard
- Data governance standard

_The standards themselves belong outside this specification._

---

## 25. Tooling / Repository Profile

Do not put model or provider assignments here.

Atlas records the project's commands in `atlas-run/tooling.yaml`, which the Builder fills from the repository. List any commands, tools, or targets that are required here so the Builder uses them:

The tooling profile defines commands such as:

- test
- lint
- format check
- type check
- security scan
- secret scan
- dependency scan

_This specification defines what must be verified, not which tool performs the verification._

---

## 26. Definition of Done

The project is complete only when:

- [ ] all required stories are verified;
- [ ] all phase exit conditions pass;
- [ ] required integration behavior is verified;
- [ ] required failure, recovery, and fallback paths (§10) are tested;
- [ ] required security checks and requirements (§13) pass;
- [ ] required performance/reliability and non-functional targets (§14, §23) are measured and met;
- [ ] required regression checks pass;
- [ ] required documentation is complete;
- [ ] required observability fields are present and verified (§15), where applicable;
- [ ] outcome-evidence instrumentation (§15 Outcome Evidence Requirements) is built and verified, and the Outcome Evaluation phase is scheduled with an owner and date, where applicable;
- [ ] guardrail and escalation paths are tested (§11), where applicable;
- [ ] memory scope, retention, and isolation are verified (§12), where applicable;
- [ ] eval suite has been run and results recorded (§22), where applicable;
- [ ] every retained portability requirement (§17) has a recorded verification result;
- [ ] no unresolved blocking findings remain;
- [ ] no unresolved blocking Open Questions remain (§28);
- [ ] finalization passes.

> **Done does not mean validated.** Completing this checklist shows the system was built to contract. The status of each product hypothesis is recorded in the PEX (§3 register) and is decided by the Outcome Evaluation phase, not by this checklist.

---

## 27. Acceptance Matrix

| Requirement                                                                                                   | Source section | Hypothesis / XD (if any) | Story | Acceptance Criterion | Evidence Required                                        | Status |
| :------------------------------------------------------------------------------------------------------------ | :------------- | :----------------------- | :---- | :------------------- | :------------------------------------------------------- | :----- |
| [FR/INV/Failure/Guardrail/Memory/Security/Performance/Observability/Outcome-Evidence/Eval/NFR/Portability ID] | [§]            | [HX-### / XD-### or -]   | [X.Y] | [AC]                 | [Evidence type — e.g. log output, test run, eval result] | DRAFT  |

This matrix should make it possible to trace:

```
PEX Hypothesis / Experience Decision
    ↓
Requirement
    ↓
Story
    ↓
Acceptance Criterion
    ↓
Execution Evidence
    ↓
Verification
```

Every applicable item from §8 through §17, §22, and §23 must have at least one row here. Presence of a spec section is not evidence of completion — a row with recorded evidence is.

---

## 28. Open Questions

Unresolved ambiguities, including open questions carried over from the PEX handoff (PEX §9.1). Anything marked Blocking must be resolved before Status can move to APPROVED.

| Question   | Source (Atlas § or PEX ID) | Blocking? | Owner   | Resolve by      |
| :--------- | :------------------------- | :-------- | :------ | :-------------- |
| [Question] | [Source]                   | Yes/No    | [Owner] | [Date or phase] |

---

## 29. Approval

The specification is not executable until explicitly approved.

An Atlas specification must not be approved for product, real-data pilot, or production execution against a PEX whose current version has a gate decision other than PROCEED (PEX §8.3). If no PEX exists, state PEX: N/A.

**Narrow synthetic-engineering exception:** when the current PEX explicitly authorizes a controlled synthetic-data build, a human may authorize a bounded synthetic-engineering scope only if the PEX gate is not `STOP`. Keep the Atlas `Status` field within its ordinary status vocabulary; record `Approval scope: SYNTHETIC_ENGINEERING_ONLY` separately. Name the allowed scope, retain and display the PEX's actual gate, explicitly prohibit real-data/pilot/production use, and record the human authorization. This is not product approval, does not change the PEX gate, and cannot be used to resolve product or facility-policy questions. A PEX gate of `STOP` prohibits all build activity. The project build plan/runtime must enforce the restriction. Add the field `Approval scope: NONE | SYNTHETIC_ENGINEERING_ONLY | PRODUCT_PILOT_PRODUCTION` to this approval record.

- **Status:** DRAFT | APPROVED | BLOCKED | STOPPED
- **Approval scope:** NONE | SYNTHETIC_ENGINEERING_ONLY | PRODUCT_PILOT_PRODUCTION

`Status: APPROVED` authorizes execution only when Approval scope is explicitly `SYNTHETIC_ENGINEERING_ONLY` or `PRODUCT_PILOT_PRODUCTION`. `NONE` means no execution authorization. `PRODUCT_PILOT_PRODUCTION` requires PEX gate `PROCEED`; `SYNTHETIC_ENGINEERING_ONLY` requires explicit PEX authorization and is prohibited when the PEX gate is `STOP`.

- **Version:**
- **Approved By:**
- **Approved At:**
- **PEX ID and version:**
- **PEX gate decision and date:**
- **Unvalidated hypotheses accepted for build (IDs):**
- **Approval Notes:**

---

## 30. Specification Amendment

Once approved, this specification is locked.
A defect discovered during implementation does not permit an agent to silently edit this file.

### Amendment triggers

- **Trigger A — SPEC_DEFECT:** Implementation discovers a contradiction or a false verifiable assumption (§5.1).
- **Trigger B — Hypothesis change:** A hypothesis listed in §5.2 or in the Acceptance Matrix becomes INVALIDATED in a way that affects approved requirements, scope, guardrails, or system behavior, or the PEX §8.4 decision is PIVOT or STOP. This is learning, not a defect, but approved requirements may now be wrong or unnecessary.
- **Trigger C — PEX amendment:** The PEX changes in a way that affects outcomes, guardrails, experience decisions, or scope.

### Process

```
Trigger A, B, or C
        ↓
Evaluator or owner records the trigger
        (Trigger A: SPEC_DEFECT; story becomes BLOCKED)
        ↓
Human reviews specification
        ↓
APPROVE / REJECT amendment
        ↓
If approved:
    increment version
    record change
    reconcile the work plan (the execution plan derived from §20–§21)
    determine affected stories
    update §5.2, PEX version and gate fields if affected
        ↓
Affected work becomes eligible
```

### Amendment Record

- **Amendment ID:**
- **Trigger:** A | B | C
- **Previous Version:**
- **New Version:**
- **Date:**
- **Requested Change:**
- **Reason:**
- **PEX version / hypotheses affected:**
- **Affected Requirements:**
- **Affected Phases:**
- **Affected Stories:**
- **Approved By:**
- **Approval Date:**

---

## 31. Final Notes

[Project-specific notes that belong to the contract but do not fit elsewhere.]

---

## Specification Principle

The specification describes the required outcome and constraints.

It should not prescribe:

- a specific AI model;
- a specific AI provider;
- a specific IDE;
- a specific agent runtime;
- a particular prompt;
- an implementation technique unless that technique itself is a requirement;
- internal code structure unless required by an explicit contract (for example, the retained items in §17 Portability Requirements).

Those concerns belong in the appropriate Atlas role file, `atlas-run/tooling.yaml`, domain standard, or implementation artifact.

A section in this template describes intent. It only becomes an enforced requirement once it has a Story, an Acceptance Criterion, and a row in the Acceptance Matrix with recorded evidence. When writing or reviewing a spec built from this template, treat any applicable §10–§17, §22, or §23 item with no matching story as unfinished spec work, not as an optional section.

Build correctness and product validity are different questions. This specification answers the first. Product beliefs stay labeled as hypotheses until the PEX records evidence that validates them.
