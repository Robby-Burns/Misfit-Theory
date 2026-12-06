# Validation Results — Atlas Guides V4

Validation was run against the package source tree before packaging.

| Check                             | Result | Details                                                                                                                                                                         |
| --------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static consistency suite          | PASS   | 32 tests passed using `python -B -m unittest discover -s tests -v`.                                                                                                             |
| Roles act instead of waiting      | PASS   | No workflow file depends on an orchestrator; every role has Start and Finish sections, commits, records its model, updates `state.yaml`, and ends with a handoff.               |
| Handoff routing                   | PASS   | The routing table covers every result that hands off; the paste-ready prompt shape is identical in the protocol, template, and README.                                          |
| Decisions and stops               | PASS   | One six-item stop list, defined once; ambiguity is decided and logged; unrequested scope is deferred; no blocking `UNKNOWN` applicability.                                      |
| Independence                      | PASS   | All four judging roles check that they are a different model and stop otherwise; judging roles rerun evidence instead of trusting it.                                           |
| Loops and resolution              | PASS   | Two Builder passes, three Resolver loops, NR-1, fresh-session verification, Evaluator-side evidence-gap stop, phase-gate second-failure stop.                                   |
| File references                   | PASS   | Every `workflow/`, `roles/`, `standards/`, and `templates/` path named in the package exists.                                                                                   |
| YAML parse                        | PASS   | `models.yaml`, `templates/run/state.yaml`, `templates/run/tooling.yaml`, and the resolution fixture parse with PyYAML.                                                          |
| Text hygiene                      | PASS   | UTF-8 throughout; no control characters, HTML entities, escaped-Markdown runs, `[cite: N]` markers, machine-specific paths, or embedded credentials; no compiled files shipped. |
| Product name and release metadata | PASS   | Only the Atlas name appears in file names and content; README, changelog, validation report, and package root identify Atlas Guides V4.                                         |

## Scope of validation

These checks confirm that the documents agree with each other. They do not run a project build. The workflow's real behavior depends on the coding agents that play each role following the instructions, so a pilot on a small project is the right next step before relying on it for important work.
