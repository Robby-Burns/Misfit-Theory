# Atlas Guides — Finalization

Runs once, after the last phase gate passes.

1. **Finalizer** (new chat): records the baseline commit, performs one bounded cleanup and readiness pass, runs the full verification profile and any applicable deployment and fresh-setup checks, writes its report, and hands off with `READY_TO_REVIEW` (or `STOPPED` under the stop list).
2. **Finalization Reviewer** (new chat, different model from the Finalizer): independently reruns the checks, inspects the full Finalizer diff, and returns `PASS`, `FAIL`, or `UNVERIFIED`.
3. A `FAIL` caused by the Finalizer's own changes gets one remediation by the Finalizer, followed by another review. Anything else that isn't `PASS` stops the flow.
4. `PASS` sets the position to `COMPLETE`.

Deployment and fresh-database checks apply when `docs/` or the project describes a deployment target or a database. Deploying to a non-production target the documents describe is part of the job. Deploying to production, or touching real data, needs explicit authorization in `docs/` (stop rule 2). When a check does not apply, record `NOT_APPLICABLE` with the reason.

If cleanup breaks something and the cause isn't clear, prefer reverting to the baseline commit (with a new commit, never by rewriting history) over guessing.
