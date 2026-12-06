# Atlas Guides V4 — Self-Driving, Multi-Model Delivery Workflow

Atlas Guides is a set of role instructions for building software with AI coding agents. Each role does its job, runs its own checks, records the results in the repository, and hands off to the next role. Judging roles run on a different model from the role whose work they judge, so no single model's habits shape the whole build. The person's job during the build is to carry each handoff prompt to a new chat on the right model, or to let Claude Cowork do it.

The human thinking happens up front, in the documents you write before the flow starts. During the flow, roles decide and keep going; they stop only for the short list in `workflow/decisions-and-stops.md`.

## Before you start

1. Write the project specification and, if you use one, the Product Experience Specification (PEX), using `templates/extended/`. Prepare and review them in a separate chat.
2. Put them in `docs/` in a git repository. Copy this package, unchanged, into the repository as `atlas/`.
3. Fill in `atlas/models.yaml` (a copy for your own reference): which model plays which role. The Plan Reviewer, Checker, Evaluator, and Finalization Reviewer must use a different model from the role they judge; different providers are best.
4. Each role's chat needs access to the repository and the ability to run commands (a coding agent such as Claude Code, Codex, Gemini CLI, Cursor, or similar).

## Start the flow

Open a chat with your Builder model in the repository and paste:

```text
You are the Atlas Builder for PLAN (planning).
Read atlas/kernel.md, then atlas/roles/builder.md, and follow them.
There is no atlas-run/ folder yet: this is the first run.
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```

## Then repeat

Every role ends with a message like:

```text
Atlas: S-03 Builder done — SUBMITTED_FOR_CHECK.
Next: Checker on a model that is different from <Builder model>.
Prompt (also in atlas-run/handoffs/S-03/01-builder-1.md):
<prompt>
```

Open a new chat on that model, in the same repository, and paste the prompt. That's all. When the flow stops, the message says why and what to provide; the details are in `atlas-run/open-questions.md`. Anything the roles decided on their own is in `atlas-run/decisions.md`, for you to read whenever you like.

## The flow

```text
Builder (plan) → Plan Reviewer (optional) → Builder (disposition)
Per phase:
  UI/UX Designer (only if the phase has UX stories; designs all of them at once)
  Per story:
    Builder → Checker                                     verified → next story
    → Builder pass 2 → Checker pass 2                     verified → next story
    → Evaluator → Resolver ⇄ Evaluator (up to 3 loops)   resolved → next story
  Checker runs the phase gate after the phase's last story (same chat)
Finalizer → Finalization Reviewer (one remediation at most) → COMPLETE
```

Routing details: `workflow/handoff.md`. States: `workflow/state-machine.md`.

## Contents

- `kernel.md` — the operating rules every role follows.
- `roles/` — complete instructions for each role: Builder, Plan Reviewer, UI/UX Designer, Checker, Evaluator, Resolver, Finalizer, Finalization Reviewer.
- `workflow/` — contracts and status words, run files, handoff protocol and routing, decisions and stops, evidence, state machine, design step, phase gate, resolution, and finalization.
- `standards/` — verification lenses (ten), coding, MCP, agentic-architecture, and non-coding agent standards (the last two apply only to projects that build AI agents).
- `knowledge/` — reusable failure patterns and lessons.
- `templates/run/` — starter run files the Builder copies to `atlas-run/` on the first run.
- `templates/` — handoff, work plan, design handoff, product discovery, quick-audit plan review; `templates/extended/` — project specification, PEX, and the full plan review.
- `models.yaml` — model assignment and independence rules.
- `tests/` — static consistency checks for this package (`python -B -m unittest discover -s tests -v`).

## Configuration rule

Don't edit the package to add project details. Everything project-specific lives in `docs/` (written by you) and `atlas-run/` (written by the roles).
