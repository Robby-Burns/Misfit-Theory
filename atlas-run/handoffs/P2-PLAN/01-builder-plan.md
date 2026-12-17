# Handoff — P2-PLAN / 01-builder-plan

```text
Unit:                 P2-PLAN
Role:                 Builder
Pass / loop:          1
Model:                OpenCode/opencode/tidepool-alpha
Input handoff commit: (P2-DESIGN complete)
Start commit:         (plan content commit)
End commit:           (plan content commit; this handoff committed as its direct descendant)
Result:               SUBMITTED_FOR_REVIEW
Design version:       v1 (S-2.1, S-2.2, S-2.3)
```

## What I did

Read `atlas/kernel.md`, `atlas/roles/builder.md`, `atlas/workflow/design.md`, `atlas/workflow/handoff.md`, `atlas/workflow/decisions-and-stops.md`, `atlas/workflow/contracts.md`, `atlas/workflow/state-machine.md`, `atlas-run/handoffs/P2-DESIGN/01-designer.md`, `atlas-run/design/S-2.1.md`, `atlas-run/design/S-2.2.md`, `atlas-run/design/S-2.3.md`, `atlas-run/work-plan.md`, `atlas-run/decisions.md` (D-026–D-030), `atlas-run/state.yaml`, `atlas-run/tooling.yaml`.

Created Phase 2 implementation plan for stories S-2.1, S-2.2, S-2.3. Sequenced as S-2.1 → S-2.2 → S-2.3 based on dependencies (S-2.2 depends on S-2.1's Mastery Mode entry; S-2.3 depends on S-1.1/S-1.5 only). All stories have UX Design REQUIRED with design handoffs v1 READY_FOR_IMPLEMENTATION.

No production code was written. No `docs/`, `atlas/`, `.idea/`, `pyproject.toml`, or prior handoff/evidence files modified.

## Phase 2 Plan Summary

| Story | UX Flag | Design | Dependencies | Build Order |
|---|---|---|---|---|
| **S-2.1** Adaptive Spaced Repetition & Mastery Mode Entry | REQUIRED | S-2.1.md v1 | S-1.5 | **1st** |
| **S-2.2** Content Validation Pipeline & 3 Game Engines | REQUIRED | S-2.2.md v1 | S-1.2, S-1.5, S-2.1 | **2nd** |
| **S-2.3** Points/Coins Economy & Trophy Room | REQUIRED | S-2.3.md v1 | S-1.1, S-1.5 | **3rd** (parallel-able after S-2.1) |

## Implementation Sequence

### S-2.1: Adaptive Spaced Repetition Scheduler & Mastery Mode Entry
**Scope:** `/mastery` page, `src/lib/mastery/spaced-repetition.ts`, `src/app/mastery/*` routes
**Key components:**
- `DueQueueCard` — subject-grouped due concepts with `next_review_at` badges
- `EntryModeSelector` — Quick Practice / Mastery Mode / Campaign Mode (disabled until S-3.2)
- Scheduler algorithm: dynamic intervals based on retrieval accuracy + hint reliance (no response time penalty)
- Failed delayed retrieval: `mastered` → `needs_review`, interval reset
- Quick Practice: random concept at child's grade
- `mode_selected` telemetry on entry mode selection

**TDD sequence:**
1. Scheduler simulation tests (accurate, inaccurate, hint-heavy histories)
2. `spaced-repetition.ts` implementation
3. `/api/mastery/due` route (returns concepts with `next_review_at <= now()`, status ≠ `unseen`)
4. `/mastery` page with DueQueueCard + EntryModeSelector
4. LearningWorkspace integration (reuse S-1.4 shell)

### S-2.2: Content Validation Pipeline & First 3 Game Engines
**Scope:** `src/lib/content/validator.ts`, 3 game components, validated problem bank
**Key components:**
- `validator.ts` — Zod schemas, curriculum/grade check, SymPy answer verification, transfer problem structural distinctness
- `StepBuilder.tsx` — ordered step construction (drag/drop or numbered input)
- `SpotTheBug.tsx` — step sequence with single injected error
- `ConceptMatcher.tsx` — two-column match pairs (concept ↔ representation/definition)
- `GameRoundWrapper.tsx` — ACTIVE_SOLVING enforcement, common game infrastructure
- Validated static concept problem bank (fallback), shared with S-3.1 via `evals/golden-protege-transfer.json`

**TDD sequence:**
1. Zod schemas + curriculum check + SymPy verification tests
2. `validator.ts` pipeline implementation
3. StepBuilder component + tests
4. SpotTheBug component + tests
5. ConceptMatcher component + tests
6. GameRoundWrapper + LearningWorkspace integration
7. Validated problem bank + fallback logic
8. E2E gameplay + mastery evidence verification

### S-2.3: Idempotent Points/Coins Economy & Multi-Year Trophy Room
**Scope:** `src/lib/economy/ledger.ts`, `TrophyRoom.tsx`, `Shop.tsx`, streak logic
**Key components:**
- `ledger.ts` — DB transactions with row-level locking, `CHECK (coins_balance >= 0)`, `UNIQUE (family_id, child_id, idempotency_key)`
- `TrophyRoom.tsx` — permanent shelf layout (additions only)
- `Shop.tsx` — theme/audio unlocks grid (Coins only, no real-world coupons)
- `StreakIndicator.tsx` — non-punitive streak (pause on missed day, never erase Points)
- `coins_awarded` telemetry, immutable economy audit entries

**TDD sequence:**
1. Ledger tests (idempotency, caps, transaction atomicity, rollback)
2. `ledger.ts` implementation
3. TrophyRoom component + tests
4. Shop component + tests
5. Streak logic + tests
6. LearningWorkspace header integration (EconomyHeader)

## Cross-Story Constraints

1. **ACTIVE_SOLVING DOM purity** (S-1.4 contract): All Phase 2 UIs inside LearningWorkspace must enforce zero Engagement Layer nodes, zero decorative animations, zero unrequested timers
2. **S-1.6 Token Contract**: All Phase 2 UIs consume 4-preset × 6-layer semantic CSS tokens
3. **Mastery Engine Integration** (S-1.5): S-2.1 scheduler reads from `concept_mastery`; S-2.2 games write evidence via `POST /api/mastery/record`; S-2.3 awards triggered by mastery transitions
4. **Verifier Service** (S-1.2): S-2.2 game engines use SymPy for deterministic answer validation
5. **Transfer Problem Distinctness** (AC-2.2.1): Vary context/structure beyond digit swaps
5. **Non-Punitive Economy** (AC-2.3.1): Streak pauses, never erases; zero coins for repeated failures/below-grade tasks
6. **Model Independence**: Builder (tidepool-alpha) ≠ Checker (gemini-4-hydrogen) ≠ Evaluator (claude)

## Risk Mitigation

| Risk | Mitigation |
|---|---|
| Scheduler complexity | TDD with synthetic histories first; 1-day fallback on error |
| Game engine ACTIVE_SOLVING purity | GameRoundWrapper enforces; Checker DOM inspection |
| Transfer problem distinctness | Structural comparison (not just digit diff); automated test |
| Economy transaction safety | DB transactions + row-level locking; CHECK constraint |
| Non-punitive streak | Explicit "pause not erase" logic; test missed day → resume |
| Validated problem bank | Static JSON, no AI generation; shared with S-3.1 via evals |

## Deferred / Open Questions

- `Q-007` local Playwright/Postgres/registry verification required before evidence claims
- `Q-008` live AI/OCR/cold-start deferred
- Campaign Mode entry button visible but disabled until S-3.2 (PEX-001 §5/§6.3 XD-004)
- `evals:p2` at Phase 2 gate (D-011, D-014) — owns validated bank with S-3.1

## Next

Next role: Plan Reviewer (`P2-PLAN` review) · Model rule: Antigravity/Gemini 4 Neon (High) — different from Builder

```text
You are the Atlas Plan Reviewer for P2-PLAN (pass 1).
Read atlas/kernel.md, then atlas/roles/plan-reviewer.md, and follow them.
Start from atlas-run/handoffs/P2-PLAN/01-builder-plan.md at commit (plan content commit).
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```