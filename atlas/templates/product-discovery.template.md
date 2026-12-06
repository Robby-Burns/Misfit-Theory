# Product Discovery and Experience Template

Use this optional template before a project contract when product or user uncertainty matters. It is not implementation authority and does not replace the approved project contract.

## Decision context

Initiative: [name]
Decision to support: [decision]
Primary user and goal: [user and goal]
Risk: LOW | MEDIUM | HIGH

## Hypothesis

We believe [user] experiences [problem] while trying to [goal] because [suspected cause].

| ID   | Type                                   | Belief   | Expected signal/bar | Evidence state                                   |
| ---- | -------------------------------------- | -------- | ------------------- | ------------------------------------------------ |
| [ID] | problem/user/workflow/experience/value | [belief] | [signal]            | UNTESTED/SUPPORTED/TESTING/VALIDATED/INVALIDATED |

Do not confuse work state (proposed, designed, implemented, retired) with evidence state.

## Primary workflow

```text
Trigger → understand → decide → act → observe outcome → recover if needed
```

Describe important loading, empty, error, pending, uncertainty, approval, success, and recovery states.

## Evidence gate

Gate: `PROCEED | REVISE | DEFER | STOP`

Record evidence source type, interpretation limits, decision owner/date, remaining uncertainty, and next evidence needed. A prototype, document, or implementation is not itself validation.

## Handoff

Link the approved experience decisions, user-visible requirements, constraints, guardrails, accessibility/trust needs, open questions, and evidence limitations into the project contract. Keep candidate technical implications clearly separate from approved requirements.
