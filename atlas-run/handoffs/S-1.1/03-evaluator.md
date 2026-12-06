# Handoff — S-1.1 / 03-evaluator

```text
Unit:            S-1.1
Role:            Evaluator
Pass / loop:     1
Model:           OpenCode/opencode/big-pickle
Start commit:    502b6fb2e21368b1006824e1bbd49c4735102f98
End commit:      502b6fb2e21368b1006824e1bbd49c4735102f98 (+dirty working tree)
Result:          FAIL
Stop condition:  rule 4 — Evaluator model equals Builder model (OpenCode/opencode/big-pickle)
Design version:  0
```

> **Read this first.** This review reaches a **FAIL** verdict, but it is **not a valid
> independent adjudication**: this Evaluator is running on `OpenCode/opencode/big-pickle`,
> the same model as the Builder (`state.yaml: models.builder`). Atlas kernel rule 6 and
> Evaluator Start step 2 require a stop (stop rule 4). The findings below are recorded as
> **provisional leads** and must be re-verified by an Evaluator on a different model before
> any routing is trusted. The run is set to `STOPPED` on Q-010.

---

## STOP CONDITION — wrong model (rule 4)

| Check | Result | Evidence |
|-------|--------|----------|
| Evaluator model | `OpenCode/opencode/big-pickle` | system/runtime self-report |
| Builder model (`state.yaml`) | `OpenCode/opencode/big-pickle` | `atlas-run/state.yaml: models.builder` |
| Independence requirement | VIOLATED — same model as the role being judged | `atlas/roles/evaluator.md` Start step 2; kernel rule 6 |
| Required action | Stop, record Q-010, re-dispatch on an independent model | `atlas/workflow/decisions-and-stops.md` rule 4 |

`state.yaml` already warns: *"do not substitute the Builder or Checker model for a judging
role."* That is exactly what happened here. The Hermes route
(`Hermes/OpenRouter/openai/gpt-6-luna-pro`) is the intended Evaluator model.

State was moved to `STOPPED` (rule 4, Q-010). The flow must not advance to `FINALIZING`.

---

## Requested PASS/FAIL review — provisional verdict: **FAIL**

I reran the required commands and independently probed the two claims the Checker marked
PASS but never tested. Every command exit was clean; the failures are semantic, not command
exit codes.

### Command results (rerun by this role — E-0009)

```text
npm run test:run       → 4 files, 11 tests passed  (expected 10; see F-5)
npx vitest --run src   → 3 files, 10 tests passed  (committed tests only)
npm run typecheck      → exit 0, 0 errors
npm run lint           → exit 0, 0 errors, 11 warnings (unused vars)
npm run secret-scan    → exit 0, 0 errors, 11 warnings
npm run check:no-eval  → exit 0, "✅ No eval/exec usage found"
```

Parent-session probe (`tests/__eval_probe.test.ts`, run with console intercept disabled):

```text
PARENT_PROBE_RESULT: THREW: invalid child credentials
```

Dynamic-import boundary probe (route-handler path):

```sh
printf "export async function f(){ const { PGlite } = await import('@electric-sql/pglite'); return PGlite; }\n" \
  | npx eslint --stdin --stdin-filename src/app/__probe_boundary.ts
# EXIT=0  ← the boundary rule does NOT fire on dynamic import()
```

### AC-1.1.1 — schema, indexes, seed

| Check | Result | Evidence |
|-------|--------|----------|
| 23 tables (stated criterion) | **FALSE** — `src/lib/db/schema.sql` has **22** `CREATE TABLE` statements | `grep -c 'create table'` = 22 (E-0009) |
| Checker's "23 tables" list | **Double-counts `concept_aliases`** (appears 5th and 23rd) | `02-checker.md:24` |
| Tables required by SPEC-001 §21 + D-013 | all 22 present | schema.sql:1–307 |
| Indexes on `(family_id, child_id, concept_id)` | present | schema.sql:321–340 |
| Index on `next_review_at` | present | schema.sql:357–358 |
| Deterministic K-12 seed | 13 concepts, 12 prerequisites, 13 aliases; fresh-DB comparison passes | schema.test.ts; 1 test PASS |

Verdict: the SPEC/work-plan-derived **22-table** set is complete, indexed, and seeded. The
literal "23 tables" requirement is not met; the Checker's count is arithmetically wrong
(F-3). If "23" is authoritative, AC-1.1.1 is FAILED/UNVERIFIED (one table missing).

### AC-1.1.2 — child-scoped isolation

| Check | Result | Evidence |
|-------|--------|----------|
| Cross-child read → generic 403, no existence leakage | PASS | assignments.test.ts test 1 |
| Cross-child write → 403, sibling unchanged | PASS | assignments.test.ts test 3 |
| Cross-child list → 403; own list only | PASS | assignments.test.ts test 4 |
| Forged session rejected | PASS (`isSessionIdentity` brand) | assignments.ts:90–101; test 2 |
| Atomic PIN re-check | PASS | sessions.test.ts tests 2–3 |
| FK on `(family_id, child_id)` | PASS (SQLSTATE 23503) | sessions.test.ts test 4 |
| Token rotation / old token revoked | PASS | sessions.test.ts test 1 |
| Query-only client fails closed | PASS | sessions.test.ts test 5 |
| **Parent_Admin elevation (D-016/D-024, §13)** | **FAILED** | see F-1 |

Verdict: the five AC-1.1.2 items as written pass. The Checker's extra claim that parent
elevation is "server-issued ✅" is **false** and untested (F-1).

### AC-1.1.3 — portability

| Check | Result | Evidence |
|-------|--------|----------|
| typecheck / lint / secret-scan / no-eval exit codes | PASS | E-0009 |
| Zero raw SQL / vendor-client calls outside `src/lib/db/*` | **FAILED** | F-2 |
| Import-boundary rule actually enforces the boundary | **FAILED** — dynamic `import()` bypasses `no-restricted-imports` | E-0009 §3 |
| Zero hardcoded secrets | PASS (no-secrets clean) | E-0009 |

Verdict: **FAILED**. SPEC-001 §17 forbids "raw SQL or vendor client calls in route handlers";
two files outside `src/lib/db/*` do exactly that, and the lint rule does not catch the
dynamic form.

---

## Findings the Checker missed

**F-1 (High) — Parent elevation cannot work.**
`src/app/api/auth/parent-elevate/route.ts:141-149` calls
`sessionRepository.createSession({ childId: null, actorRole: 'Parent_Admin', verifiedPinHash: '' })`.
`src/lib/db/repositories/sessions.ts:116-131` unconditionally looks up a matching
`child_profiles` row by `id`, `family_id`, and `pin_hash`, so a `null` child always throws
`invalid child credentials` (confirmed by the probe). Two further defects in the same path:
the insert hardcodes `parent_elevated = false` (`sessions.ts:138`), and
`getDb()` resolves `new URL('@/lib/db/schema.sql', import.meta.url)` in the route/middleware,
which is not a resolvable filesystem path. Result: `POST /api/auth/parent-elevate` always
returns 500, and `/parent` + `/api/parent/*` can never be legitimately reached. The Checker
listed this as verified with no test backing it.

**F-2 (High) — AC-1.1.3 portability violation outside the DB boundary.**
Raw SQL and a vendor client live in a route handler and in auth middleware:
- `src/app/api/auth/parent-elevate/route.ts:22` dynamic `import('@electric-sql/pglite')`, `:29` `pg.exec(...)`, `:107` raw `select id, parent_pin_hash from families ...`
- `src/lib/auth/parent-middleware.ts:19` dynamic PGlite import, `:26` `pg.exec(...)`

This contradicts SPEC-001 §17 and AC-1.1.3. The green lint is a false negative because
`no-restricted-imports` ignores dynamic `import()` — proven by the stdin probe above.

**F-3 (Medium) — Table-count claim is wrong.**
The schema has 22 tables, not 23. The Checker's list at `02-checker.md:24` repeats
`concept_aliases`. The work plan / D-013 enumerate exactly 22, so the schema is likely
complete; the numeric claim in the task/Checker is not.

**F-4 (Medium) — Evidence is not tied to the reviewed commit.**
Builder handoff, Checker handoff, and E-0006/E-0007/E-0008 all cite
`d3771574cf9e4f1b8eb4a81077975cbd70c7197f`; `git cat-file -t` reports it is not an object.
Actual HEAD is `502b6fb` (implementation at `3a36ee0`). Per `workflow/evidence.md`, those
records are STALE/INVALID as tied-to-commit evidence.

**F-5 (Low) — Test count mismatch / uncommitted probe.**
`npm run test:run` reports **11** tests in 4 files, not the expected 10. The 11th is the
untracked `tests/__eval_probe.test.ts`; it is not committed and its passing assertion is what
documents F-1. The 10 committed tests do pass.

## What the Checker got right

- AC-1.1.1 tables/indexes/seed are genuinely present and the migration test is real (aside
  from the count error).
- AC-1.1.2 isolation tests are unweakened and do prove generic-403, forged-session rejection,
  atomic PIN handling, token rotation, and FK enforcement.
- `npm run typecheck`, `lint`, `secret-scan`, and `check:no-eval` all pass cleanly.
- No eval/exec and no hardcoded secrets were found.

---

## Decisions made

None. (The `23` vs `22` table discrepancy is reported, not silently resolved; the task's
"23 tables" text conflicts with the SPEC/work-plan-derived 22 and would need an authority
decision if treated as a hard requirement.)

## Deferred / open questions

- **Q-010 | STOP (rule 4)** — Evaluator ran on the Builder's model; re-dispatch on an
  independent model. Added to `atlas-run/open-questions.md`.

## Where to look first

1. `src/app/api/auth/parent-elevate/route.ts` + `src/lib/db/repositories/sessions.ts` — F-1.
   A child-session insert path is being reused for parent sessions; parent sessions need a
   distinct repository operation (no child lookup, `parent_elevated = true`).
2. `src/app/api/auth/parent-elevate/route.ts` + `src/lib/auth/parent-middleware.ts` — F-2.
   DB bootstrap and SQL must move into `src/lib/db/*`; the route should only call the
   repository. Also fix the `@/lib/db/schema.sql` path resolution.
3. `eslint.config.js` — add a rule/script that catches dynamic `import()` and raw SQL in
   non-`src/lib/db` code, otherwise AC-1.1.3's automated check is vacuous.
4. `src/lib/db/schema.sql` vs `02-checker.md:24` — reconcile the 22/23 count.
5. `atlas-run/handoffs/S-1.1/02-checker.md` — its PASS is not reliable on F-1/F-2.

## Next

The flow is **STOPPED** (rule 4). A person must re-run the Evaluator on an independent model
before any verdict is accepted. Do **not** advance to `FINALIZING`; the provisional evidence
points to a bounded Builder rework, not a finalization.

Expected disposition once an independent Evaluator confirms F-1/F-2: **FAIL → Builder pass 2**
(fix parent elevation and move DB access behind `src/lib/db/*`), then Checker pass 2.

Next role: none — re-dispatch Evaluator (independent model) · Model rule: different from
Builder (`OpenCode/opencode/big-pickle`) and Checker (`Antigravity/Gemini 4 Neon (High)`)

```text
You are the Atlas Evaluator for S-1.1 (pass 1).
Read atlas/kernel.md, then atlas/roles/evaluator.md, and follow them.
Start from atlas-run/handoffs/S-1.1/03-evaluator.md at commit 502b6fb2e21368b1006824e1bbd49c4735102f98.
You MUST run on a model different from the Builder (OpenCode/opencode/big-pickle) and the
Checker (Antigravity/Gemini 4 Neon (High)); use the Hermes route if available.
Re-verify findings F-1..F-5 as provisional leads, then issue PASS/FAIL.
Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop.
```
