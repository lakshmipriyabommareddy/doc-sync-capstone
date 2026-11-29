# Verification report: GitHub main (29 Nov 2026, Cursor run)

Repository: https://github.com/lakshmipriyabommareddy/doc-sync-capstone
Branch checked: `main` at commit `303fbab` (the same commit as `demo/cursor`). Python removed; the old Python version is on `archive/python-main`.
Environment: Linux, Node.js v22.23.4, Playwright Chromium. Checks were run on a fresh clone of `main`.

Raw outputs are in the same folder as this report: `github-run-20261129T165127Z/`.

## Results

| # | Check | Command | Result | Output file |
| --- | --- | --- | --- | --- |
| 1 | Unit and integration tests | `npm test` | 40 tests, 40 pass, 0 fail, 0 skipped | `npm-test.txt` |
| 2 | Browser tests (Playwright) | `npm run test:e2e` | 11 passed, 0 failed | `npm-e2e.txt` |
| 3 | Build and package | `npm run build` | `dist/agentic-sdlc-doc-sync-1.0.0.tgz`, sha256 `02d17eb7d8c4979ec6b277b4520e20580b5a849f873299f0c42e68bd16ceeb2d` | `npm-build.txt` |
| 4 | Local deployment | `npm run deploy:local` | Health check ok on `http://127.0.0.1:3000/api/health` | `npm-deploy.txt` |
| 5 | Health response | `GET /api/health` | `{"status":"ok"}` | `health.txt` |
| 6 | Endpoints served | `GET /api/endpoints` | 2 endpoints; `POST /invoices` owner is `Not Found` with `notFound: ["owner"]` | `endpoints.json` |
| 7 | Dependency audit | `npm audit --omit=dev` | 0 vulnerabilities | `npm-audit.txt` |
| 8 | Cursor setup check | `npm run verify:cursor -- --e2e` | PASS (19 automated checks, 0 fail) | `verify-cursor.txt` |
| 9 | Python files on main | `git ls-tree -r origin/main` | 0 `.py` files | (command output in this report's history) |

Stopping the local server after the deploy check: `npm run stop:local` ran.

## Summary

All automated checks pass on `main`: 40 unit and integration tests, 11 browser tests, the build, the local deployment with its health check, and the Cursor setup check. The dependency audit reports no vulnerabilities. There are no Python files on `main`.

## Not verified here

- The Cursor desktop app on the maintainer's laptop (MCP sign-in, `/run-sdlc`, `/approve-step`). Use the checklist in `docs/verification/cursor-*.md`.
- The GitHub MCP server is not connected to the Cloud Agent. The repository was read and written with git credentials only.
- Windows: the tests were run on Linux. The Windows build and tests were run earlier on the maintainer's machine.
