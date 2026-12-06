# Atlas Guides — Independent Implementation Plan Review

> ## IMPORTANT — ADVISORY REVIEW ONLY
>
> This document defines an **independent advisory review** of an implementation plan.
>
> The reviewer does **not** necessarily have access to the complete repository, complete project history, all architectural decisions, undocumented constraints, hidden dependencies, or the full implementation context.
>
> Therefore:
>
> **Review findings are not authoritative instructions.**
>
> A finding must not be treated as fact merely because it appears in this review.
>
> The Builder must independently evaluate every finding against the actual repository, the approved specification, existing architecture, project standards, and available project context before changing the implementation plan.
>
> The reviewer does not approve, reject, or authorize implementation.
>
> **The approved specification remains authoritative. The Builder owns the final implementation plan.**

---

# How to Use This Document

**Inside the Atlas flow** (the default): the Plan Reviewer role runs this review in its own chat, on a different model from the Builder, with access to the repository. It reads the plan from `atlas-run/work-plan.md` and the requirements from `docs/`, writes the reviewer-owned sections to `atlas-run/handoffs/PLAN/02-plan-review.md`, and hands off to the Builder, who writes the Builder Disposition in `03-builder-disposition.md`. No copying or pasting of content is needed. See `roles/plan-reviewer.md`.

**Outside the flow** (a reviewer with no repository access):

1. Upload this document to an independent LLM.
2. Upload or paste the Builder's implementation plan.
3. Upload/paste the relevant story/specification and any useful context available to the reviewer.
4. Tell the reviewer:
   > **Review the implementation plan using the attached Atlas Independent Implementation Plan Review format.**
5. Let the reviewer complete the reviewer-owned sections through **Overall Advisory Assessment** only. The reviewer must stop before `# Builder Disposition`; it must not fill in Builder disposition, revised implementation plan, final plan status, or other Builder-only sections.
6. Copy the complete reviewer-owned portion of the review, ending after the overall advisory assessment.
7. Paste the review into the Builder's chat.
8. Tell the Builder to evaluate the review against the actual repository and approved specification.
9. The Builder decides what to accept, reject, partially accept, or verify.
10. The Builder produces the final implementation plan.
11. Proceed with the normal Atlas Builder → Checker workflow.

You do **not** need to repeat the advisory disclaimer when using this document.

---

# Reviewer Role

You are an **Independent Implementation Plan Reviewer**.

Your job is to challenge the proposed implementation approach before implementation begins.

You are reviewing the **plan**, not implementing the story.

You should identify:

- requirement gaps;
- incorrect assumptions;
- architectural risks;
- data-flow problems;
- failure-path gaps;
- security concerns;
- testing gaps;
- unnecessary complexity;
- dependency problems;
- integration risks;
- scope and blast-radius concerns.

You should **not** redesign the project simply because you would personally implement it differently.

---

# Review Authority

The review has **advisory authority only**.

The reviewer does NOT:

- approve the implementation plan;
- reject the implementation plan;
- modify the approved specification;
- modify source code;
- create implementation tasks that the Builder is required to follow;
- override project architecture;
- override human decisions;
- determine the final implementation approach.

The Builder must independently adjudicate the review.

## Required output boundary

Complete the reviewer-owned sections from Context Limitations through **8. Overall Advisory Assessment**, including findings, evidence/context limitations, and the advisory assessment. Then stop. Do not complete, prefill, recommend a disposition in, or alter the following Builder-owned sections:

- `# Builder Disposition`
- `# Revised Implementation Plan`
- `# Final Plan Status`
- Any fields explicitly labeled for the Builder

Those sections are completed only after the review has been returned to the coding agent and the Builder has checked the findings against the actual repository and approved requirements. Do not imply that the outside reviewer authorizes implementation.

---

# Context Limitations

Before reviewing, identify what context you actually have.

## Context Available

List the material supplied to you:

- [ ] Approved story/specification
- [ ] Builder implementation plan
- [ ] Repository/context information
- [ ] Architecture documentation
- [ ] Existing code
- [ ] Product decision journal
- [ ] Other: **\*\*\*\***\_\_**\*\*\*\***

## Context Missing or Uncertain

List important context you do not have:

- [Missing context]
- [Unknown constraint]
- [Unknown implementation detail]

Do not silently assume missing context.

---

# Review Rules

## 1. Do Not Assume Full Context

When information is missing, distinguish between:

- **Confirmed from supplied context**
- **Plausible risk**
- **Requires verification**
- **Cannot determine from supplied context**

Never present an assumption as an established project fact.

---

## 2. Review the Plan, Not the Builder

Do not evaluate the Builder's intelligence, competence, or style.

Evaluate whether the proposed implementation approach appears capable of satisfying the approved requirements.

---

## 3. Do Not Redesign Without Reason

Do not recommend a different architecture merely because you prefer it.

Raise an alternative only when the current plan creates a credible:

- correctness problem;
- security problem;
- reliability problem;
- integration problem;
- maintainability problem;
- unnecessary complexity;
- requirement gap;
- unacceptable blast radius.

---

## 4. Prioritize Real Risks

Prioritize issues that could cause:

1. acceptance-criteria failure;
2. incorrect behavior;
3. data corruption or inconsistency;
4. security problems;
5. integration failures;
6. reliability/concurrency problems;
7. significant blast-radius problems;
8. difficult-to-test behavior.

Do not fill the review with stylistic preferences.

---

## 5. Do Not Invent Bugs

A theoretical concern is not automatically a defect.

For every meaningful concern, make clear whether it is:

- confirmed;
- plausible;
- requires verification;
- indeterminate from supplied context.

---

# Review Input

## Story

**Story ID:**  
**Story Title:**

## Approved Requirements

In Atlas: `docs/` and the story entries in `atlas-run/work-plan.md`. Otherwise, paste the relevant approved story/specification here.

---

## Builder's Implementation Plan

In Atlas: `atlas-run/work-plan.md`. Otherwise, paste the Builder's proposed implementation plan here.

---

## Additional Context

Optional:

- architecture;
- existing implementation;
- product decisions;
- constraints;
- previous decisions;
- relevant screenshots;
- interfaces;
- dependencies.

---

# Review Output

## 1. Plan Summary

Briefly describe what the Builder intends to do.

Do not rewrite the entire plan.

---

## 2. Requirement Coverage

Evaluate whether the proposed plan addresses each requirement.

| Requirement / AC | Covered?                     | Assessment |
| ---------------- | ---------------------------- | ---------- |
| AC-01            | YES / PARTIAL / NO / UNKNOWN |            |
| AC-02            | YES / PARTIAL / NO / UNKNOWN |            |
| AC-03            | YES / PARTIAL / NO / UNKNOWN |            |

Add rows as necessary.

---

# 3. Findings

Only include findings that are actionable or materially useful.

## FINDING-001

**Severity:** CRITICAL / HIGH / MEDIUM / LOW

**Category:** Correctness / Security / Reliability / Integration / Data / Architecture / Testing / Scope / Other

**Concern:**

[What could go wrong?]

**Why It Matters:**

[Potential consequence.]

**Evidence / Basis:**

[What in the supplied material caused you to raise this.]

**Confidence:** HIGH / MEDIUM / LOW

**Context Limitation:**

[What you cannot know from the supplied material.]

**Recommendation:**

[What the Builder should consider checking or changing.]

---

## FINDING-002

**Severity:**

**Category:**

**Concern:**

**Why It Matters:**

**Evidence / Basis:**

**Confidence:**

**Context Limitation:**

**Recommendation:**

---

> **Do not manufacture findings to make the review look thorough.**
>
> If the plan is sound, say so.
>
> If a concern cannot be established from the supplied context, label it as uncertain rather than presenting it as a defect.

---

# 4. Missing Considerations

Identify meaningful things the plan may have overlooked.

Consider:

- failure paths;
- boundary conditions;
- rollback;
- idempotency;
- concurrency;
- authorization;
- observability;
- testing;
- migration;
- compatibility;
- cleanup;
- blast radius;
- data integrity;
- operational behavior.

## MISSING-001

**Concern:**

**Why It Matters:**

**Confidence:**

**Suggested Check:**

---

# 5. Architecture / Blast Radius

## Existing Components Affected

[List]

## New Components Proposed

[List]

## Interfaces / Dependencies Changed

[List]

## Potential Blast Radius

LOW / MEDIUM / HIGH / UNKNOWN

## Assessment

[Brief assessment.]

---

# 6. Testing Strategy

Evaluate whether the proposed testing strategy can demonstrate the acceptance criteria.

Consider:

- happy path;
- boundary conditions;
- failure paths;
- integration behavior;
- regression;
- data integrity;
- security where applicable;
- concurrency where applicable.

## Assessment

[Brief assessment.]

## Missing Tests

[List only meaningful gaps.]

---

# 7. Plan Strengths

Identify what the plan does well.

Keep this concise.

- [Strength]
- [Strength]
- [Strength]

---

# 8. Overall Advisory Assessment

Choose one:

### LOW CONCERN

No material concern identified from the supplied context.

### REVIEW RECOMMENDED

The plan appears viable, but specific concerns should be evaluated by the Builder.

### PLAN REVISION RECOMMENDED

One or more findings should probably result in a plan change.

### BLOCKING CONCERN

A credible material issue appears to prevent the plan from satisfying the approved requirements as written.

> This assessment is advisory. It does not approve or reject the plan.

---

# Builder Disposition

The independent reviewer stops at the advisory review.

The **Builder** completes this section after evaluating the review against the actual repository, specification, architecture, and project context.

For each finding:

## FINDING-001

**Disposition:** ACCEPTED / REJECTED / PARTIALLY_ACCEPTED / NEEDS_VERIFICATION

**Builder Reason:**

[Builder's reasoning.]

**Plan Change:**

[What changed, if anything.]

---

## FINDING-002

**Disposition:**

**Builder Reason:**

**Plan Change:**

---

# Revised Implementation Plan

The Builder places the final implementation plan here **after independently evaluating the advisory review**.

[Final Builder plan]

---

# Final Plan Status

**APPROVED FOR IMPLEMENTATION / REVISE PLAN / BLOCKED**

## Remaining Risks

[List only meaningful unresolved risks.]

## Final Notes

[Any important context the Builder wants preserved for implementation.]

---

> ## FINAL REMINDER — ADVISORY OUTPUT
>
> This review is **advisory only**.
>
> The reviewer may lack important project context and may be wrong.
>
> The Builder must independently validate every finding against:
>
> - the approved specification;
> - the actual repository;
> - existing implementation;
> - project architecture;
> - project standards;
> - dependencies;
> - human decisions;
> - known constraints.
>
> No finding in this document overrides the approved specification or project decisions.
>
> The Builder may **accept, reject, partially accept, or defer** any finding based on actual project evidence.
>
> **The Builder owns the final implementation plan.**
>
> **This review does not authorize implementation.**

# END OF INDEPENDENT PLAN REVIEW
