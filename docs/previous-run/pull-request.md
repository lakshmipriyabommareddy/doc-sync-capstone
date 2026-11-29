# SUP-1: Automated Documentation Sync (agentic SDLC)

## Summary

Adds a Node.js tool that generates `docs/API.md` from `sources/billing-api.json`, a hardened local web console and REST API with SQLite history, build and local deployment scripts, Gherkin and Playwright tests, and the GitHub Copilot harness (agents, skills, instructions, hooks, MCP) that drives the SDLC. Everything runs on Node.js with the standard library; there is no Python.

## Changes Made

- Sync core: `src/sync.js`, `redact.js`, `paths.js`, `quality.js`, `errors.js`; CLI `src/cli.js`.
- Server and history: `src/server.js`, `src/history.js`, `db/schema.sql`.
- Console: `web/index.html`, `app.js`, `styles.css`.
- Tests: `test/*.test.js`, `features/documentation-sync.feature`, `e2e/*`.
- Delivery: `scripts/build.mjs`, `deploy-local.mjs`, `stop-local.mjs`.
- Copilot harness: `.github/` (11 agents, 5 skills, 3 instruction files, `run-sdlc` prompt, hooks), `scripts/hooks/sdlc-hook.mjs`, `.mcp.json`, `.vscode/mcp.json`.
- Documents: analysis, requirements, architecture, design review, plan, HLD, LLD, wireframes, deployment, review, verification, status.

## Test Evidence

From `docs/verification-report.md` (2026-11-27, Node v22.23.4):

- `npm test`: 40 tests, 40 pass.
- `npm run test:e2e` (Chromium): 6 tests, 6 pass.
- `npm run sync` and `--verify-only`: quality check passed, 2 endpoints, 1 Not Found.
- `npm run build`: artefact `agentic-sdlc-doc-sync-1.0.0.tgz`, sha256 `7ec2fe65...fe84`.
- `npm run deploy:local`: health check ok, sync via the API ok.
- `npm audit`: 0 vulnerabilities.
- Code review findings F1-F3 fixed with regression tests; F4-F6 accepted.

## Known Limitations

- Confluence: the Atlassian site returned 404 for Confluence, so the documents are in `docs/` and are ready to paste, not published.
- Jira project `mm-learning-group-1` does not exist on this site; the work is tracked under SUP-1 to SUP-9.
- CodeMie and the `claude-code` CLI were not available; the Copilot agents are the assistants in this build.
- No GitHub push or pull request was created from this environment (no credentials); this file is the pull request body.
- The Copilot agents, skills, prompt and hooks were not executed in VS Code here; only the hook script is tested.
- `node:sqlite` is experimental in Node 22 and prints a warning; the console falls back to in-memory history if it is missing.
- F4: descriptive auth text such as `Bearer token (JWT) required` is shown as `Not Found` (safe direction).
- F5: duplicate endpoints are rendered twice. F6: Markdown links in the source are copied as text; renderers must sanitise them.
- Human approvals in `docs/sdlc-status.md` are not filled in; the approver must record them.

## Reviewer Checklist

- [ ] FR-1..FR-12 are covered (see the traceability table)
- [ ] D1-D10 and F1-F3 have tests that fail without the control
- [ ] No secret appears in code, docs, logs or the Jira comments
- [ ] `npm test`, `npm run test:e2e` and `npm run build` pass on your machine
- [ ] `.github/` agents load in your Copilot version and MCP servers sign in
- [ ] CHANGELOG.md is accurate
