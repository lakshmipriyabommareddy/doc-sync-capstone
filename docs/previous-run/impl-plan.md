# Implementation Plan

Agent: `planner`. Input: `docs/architecture.md` (with amendments) and `docs/design-review.md`.
Tasks are ordered by dependency. A task starts only when everything in "Blocked by" is done.

| Task | Description | Files | Jira | Blocked by |
| --- | --- | --- | --- | --- |
| T1 | Failing tests for redaction, paths, atomic sync (D4, D5, D9) | `test/redact.test.js`, `test/sync.test.js` | SUP-3 | none |
| T2 | Redaction, path confinement, sync core, quality check | `src/redact.js`, `src/paths.js`, `src/sync.js`, `src/quality.js` | SUP-2, SUP-3 | T1 |
| T3 | CLI | `src/cli.js`, `test/cli.test.js` | SUP-2 | T2 |
| T4 | History with SQLite and memory fallback (D8, D10) | `src/history.js`, `db/schema.sql`, `test/history.test.js` | SUP-6 | T2 |
| T5 | REST API and hardening (D1, D2, D6, D7) | `src/server.js`, `test/server.test.js` | SUP-5 | T2, T4 |
| T6 | Web console (D3) | `web/index.html`, `web/app.js`, `web/styles.css` | SUP-4 | T5 |
| T7 | Gherkin cases | `features/*.feature` | SUP-8 | T2 |
| T8 | Playwright E2E | `e2e/*` | SUP-8 | T6, T7 |
| T9 | Build script and artefact | `scripts/build.mjs` | SUP-7 | T3, T5, T6 |
| T10 | Local deployment script | `scripts/deploy-local.mjs` | SUP-7 | T9 |
| T11 | Copilot customisations: agents, skills, instructions, prompt, hooks, MCP | `.github/**`, `.mcp.json` | SUP-9 | none |

## Blocked tasks

- T3, T4 cannot start until T2 is done.
- T5 waits for T2 and T4; T6 waits for T5.
- T8 waits for the console (T6) and the scenarios (T7).
- T9 waits for T3, T5 and T6; T10 waits for T9.

## Definition of done

All tests pass with the Node standard library; Playwright passes against the running console; `npm run build` creates the artefact; `npm run deploy:local` serves it and the health check passes.
