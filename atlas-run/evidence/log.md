| E-0001 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | pytest services/verifier/tests -v | 0 | AC-1.2.1 |
| E-0002 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | grep eval/exec in production code | 0 | AC-1.2.2 (no eval/exec) |
| E-0003 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | CLI subprocess stdin/stdout JSON test | 0 | AC-1.2.3 (subprocess boundary) |
| E-0004 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | Red Team adversarial tests | 0 | AC-1.2.2 (security), Red Team lens |
| E-0005 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | mypy --strict services/verifier | 1 | Type safety (AC-1.2.2) |
| E-0006 | 2026-12-07 | Checker | Antigravity/Gemini 4 Neon (High) | S-1.2 | 6fc537a | ruff check services/verifier | 1 | Code quality |