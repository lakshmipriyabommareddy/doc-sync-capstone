# Analysis: gaps and enhancements

Baseline application: the earlier Python `docsync` prototype (CLI that renders `sources/billing-api.json` into `docs/API.md`). It works, but it is limited. This run analyses it and plans the enhancements. Jira parent: SUP-1, with sub-tasks SUP-2 to SUP-9.

## Gaps found

| ID | Gap | Impact |
| --- | --- | --- |
| G1 | Python only; the SDLC itself was driven by a Python orchestrator script | Extra runtime; the pipeline was not driven by Copilot customisations alone |
| G2 | CLI only; no way to look at the endpoints or trigger a sync from a browser | Hard to demo and to review |
| G3 | No HTTP API | Other tools cannot trigger or read a sync |
| G4 | No record of past syncs | No audit trail |
| G5 | No build, package or deploy step | Nothing deployable |
| G6 | No Gherkin cases and no browser-level tests | Behaviour is not stated in business language |
| G7 | Jira and Confluence were not part of the flow | Requirements and documents lived only in the repo |

## Enhancements

| ID | Enhancement | Jira | Closes |
| --- | --- | --- | --- |
| E1 | Node.js port of the sync core and CLI (no dependencies) | SUP-2, SUP-3 | G1 |
| E2 | Web console (front end) | SUP-4 | G2 |
| E3 | REST API with local-only hardening (back end) | SUP-5 | G3 |
| E4 | Sync history in SQLite | SUP-6 | G4 |
| E5 | Build script, `.tgz` artefact, local deployment | SUP-7 | G5 |
| E6 | Gherkin cases, unit and integration tests, Playwright E2E | SUP-8 | G6 |
| E7 | Copilot-native SDLC: agents, skills, instructions, hooks, MCP; no Python | SUP-9 | G1, G7 |

## Constraints

- No Python anywhere in this repository.
- No runtime dependencies. Playwright is a dev dependency used only for E2E tests.
- Jira and GitHub access go through MCP servers (`.mcp.json`).
