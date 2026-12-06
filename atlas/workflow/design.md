# Atlas Guides — Design Step (UI/UX Designer)

## When it runs

Once per phase, before that phase's first story, if any story in the phase is marked `UX Design: REQUIRED` in the work plan. The Designer designs all of those stories in one chat. Phases without UX stories skip this step.

## How UX applicability is decided

The Builder marks each story when writing the work plan, from `docs/`: a story that adds or changes a screen, route, user flow, form, dashboard, interaction, or user-visible state is `REQUIRED`. Backend-only stories are `NOT_REQUIRED` with a one-line rationale. An unclear case is decided by the Builder and logged as a decision; it is not a stop.

## What the Designer produces

One file per story at `atlas-run/design/<story>.md` using `templates/design-handoff.template.md`, each with a version number and status:

- `READY_FOR_IMPLEMENTATION` — the Builder can build it without inventing user-visible behavior.
- `NOT_REQUIRED` — on review, the story has no user-visible surface (record why).
- `BLOCKED` — part of the design depends on something `docs/` doesn't settle and that would be risky to guess (for example, a legal or pricing rule). Design everything else, mark only the blocked part, and log it in `open-questions.md`. The Builder builds the rest; the blocked part is deferred. This is not a stop.

Where `docs/` is silent on ordinary design questions (layout, wording, empty states, focus order), the Designer decides from the existing design system and logs decisions.

## Rules the Builder and Checker follow

- The Builder builds the design as written. If something is infeasible, the Builder makes the closest feasible choice and logs it as a decision; it does not stop.
- The Checker checks the built result against the design's acceptance-criteria mapping and the User Experience lens.
- The story's handoffs record the design file version used. If a design file changes after a story was built, the Checker re-checks the affected criteria.
- A design file is a plan, never proof that anything was built.
