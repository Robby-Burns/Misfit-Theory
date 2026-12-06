# Atlas Guides — Evidence

Roles record their own evidence. Because any role could in principle write anything into a log, Atlas makes evidence trustworthy by making it reproducible and by having each judging role rerun what it relies on.

## Evidence record

Every command or observation that supports a claim gets one record. Save the full output to `atlas-run/evidence/E-<nnnn>.txt` and append one row to `atlas-run/evidence/log.md`:

```text
| E-<nnnn> | <date-time> | <ACTOR> | <model> | <unit> | <commit sha>[+dirty] | <command or action> | <exit code / result> | <AC or lens> |
```

- IDs increase and are never reused. A rerun gets a new ID even when the command is identical, and notes the ID it supersedes.
- Never edit or delete an existing row or output file.
- Record the commit the command ran against (`git rev-parse HEAD`, plus `+dirty` when there were uncommitted changes). Evidence for a handoff should be run on the committed state.
- A screenshot or recording counts only when the record names the command or tool step that captured it and the file is saved under `atlas-run/evidence/`.
- A handoff, decision, or narrative is never evidence by itself.

## Evidence states

- `VALID` — the record is complete, the output file exists, it ran on the commit under review (or one whose relevant inputs are unchanged), and a rerun reproduces the result.
- `INVALID` — incomplete, missing its output, or a rerun contradicts it.
- `MISSING` — the claim cites no record.
- `STALE` — it ran on an older commit and relevant code, tests, dependencies, configuration, or `docs/` changed since. When unsure, treat it as stale and rerun.

## Rerun rule for judging roles

The Checker, Evaluator, and Finalization Reviewer never accept another role's evidence as proof. They rerun the checks they rely on, at the commit under review, and cite their own new records. A Builder or Resolver record that the rerun contradicts is `INVALID` and is reported as a finding.

## Lens evidence

Each verification lens has its own record (`standards/verification-lenses.md`). One full test-suite run can support the Regression lens; it does not by itself prove the Security, Boundary, Failure-path, Red Team, Runtime, Blast-radius, or User Experience lenses.
