# Design Handoff Template

```text
Story ID:
Design status: READY_FOR_IMPLEMENTATION | BLOCKED | NOT_REQUIRED
Status rationale:
Handoff version:
Source contract/story:
```

Mark any section `NOT APPLICABLE` with a reason when it genuinely does not apply.

## User goal and scope

User/actor: [who]
Goal: [what they need to accomplish]
Entry conditions: [starting state]
Exit/recovery paths: [successful and failure exits]
In scope / out of scope: [boundaries]

## Screens and interactions

| Screen/route | User action | System response | Data/API dependency |
| ------------ | ----------- | --------------- | ------------------- |
| [screen]     | [action]    | [response]      | [dependency]        |

Required states: loading, empty, success, error, disabled, restricted, permission denied, validation, timeout, partial completion, cancellation, and recovery as applicable.

Visual artifact: [wireframe / annotated screenshot / prototype reference] or [why written interaction and state detail is sufficient]. A visual artifact supplements this written contract; it does not replace it.

## Design-system alignment

Components, tokens, and patterns reused: [list]
Proposed new component or pattern: [none | description]
Rationale for any deviation: [rationale]
Design-system change needing separate approval: [none | description]

## Accessibility and responsive behavior

Document semantics, keyboard/focus order, labels, announcements, contrast, zoom/reflow, touch targets, supported viewports and input modes, responsive changes, and non-color cues relevant to the story. Design intent is not a conformance claim; implementation must still be checked.

## Traceability and handoff

| Acceptance criterion | Screen/interaction/state | Checker-observable evidence |
| -------------------- | ------------------------ | --------------------------- |
| [AC]                 | [mapping]                | [how to verify]             |

Any user-facing criterion not reflected in the design: [none | list]

Assumptions/open questions:

- [item]

Builder notes:

- [components, routes, data/API dependencies, constraints that must not change without approval]

Checker notes:

- [observable behavior, viewports/input modes to exercise, assistive-technology checks, known limitations]

## Design Quality Gate

```text
[ ] Approved product intent and story acceptance criteria reviewed
[ ] Existing experience and design-system patterns inspected where available
[ ] User journey and screen structure defined
[ ] Primary actions and outcomes specified
[ ] Applicable states addressed
[ ] Responsive behavior addressed where relevant
[ ] Accessibility addressed where relevant
[ ] User-facing acceptance criteria mapped
[ ] Data/API dependencies and constraints identified
[ ] Assumptions and unresolved decisions recorded
[ ] Builder handoff specific enough to implement
[ ] Checker can verify from observable criteria
[ ] Saved at atlas-run/design/<story>.md with version and status
```

Do not claim implementation or usability validation from this artifact alone.
