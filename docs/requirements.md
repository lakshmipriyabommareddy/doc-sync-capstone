# Requirements: SUP-46

Step 1 of the agentic SDLC. Status: approved on 2026-12-02 by Bomma Reddy Lakshmi Priya, with the recommended answers to Q1 to Q8 in `docs/analysis.md` accepted.

## Goal

Generate `docs/API.md` from `sources/billing-api.json` and never expose a secret. Prove the 8-step SDLC with CodeMie and Claude Code, with a human gate at each step and real command output as evidence.

## Functional requirements

| ID | Requirement and test | AC |
| --- | --- | --- |
| FR-1 | Defaults are source `sources/billing-api.json` and output `docs/API.md`. `npm run sync` writes it. Test: run it and compare with the source. | 1 |
| FR-2 | Each endpoint shows `method`, `path`, `summary`, `auth` and `owner`, in source order, under the heading `## <method> <path>`. | 1 |
| FR-3 | A value that is missing, null, empty, whitespace-only or not a string is written as `Not Found`. The endpoint is kept. With the default source, POST `/invoices` shows `**Owner:** Not Found`. | 1 |
| FR-4 | A credential-like value in any of the five fields is written as `Not Found`. The text never appears in the document, API, history or UI. Covered patterns: bearer tokens with a value, Basic credentials, JWTs, API-key, password and secret assignments, GitHub, AWS, Slack and Stripe tokens, and private keys. `Bearer token required` is kept. | 1 |
| FR-5 | An empty `endpoints` array is valid and the document contains `No endpoints are defined.` | 1 |
| FR-6 | A missing, empty, malformed, oversized (over 1 MiB), wrong-shape or non-object-endpoint source fails with a message that names the file but not its content, and exits 1. The existing `API.md` is byte-identical afterwards. | 1 |
| FR-7 | Source and destination stay inside the repository root, including through symlinks. The destination may not be the source or a directory. The API accepts only `.md` files under `docs/` that start with `# Billing API`. | 1 |
| FR-8 | CLI: `node src/cli.js <source> --out <file> [--verify-only]`. It exits 0 on success, 1 on `SyncError`, 2 on unexpected failure. A quality check verifies headings, field lines, no secret, and no placeholder text. | 1 |
| FR-9 | REST: `GET /api/health`, `/api/endpoints`, `/api/api-md`, `/api/history` and `POST /api/sync`. The health check returns `{"status":"ok"}`. | 1, 4 |
| FR-10 | Console: endpoints table with `Not Found` cells highlighted, a Sync now button with a success or error message, a Markdown preview, and recent history. | 1 |
| FR-11 | Every sync, successful or failed, is recorded with time, status, endpoint count, `Not Found` count and error. Failed syncs have a count of 0 and the error text. | 1 |
| FR-12 | Regression: the header badge `data-testid="not-found-badge"` reads `N field(s) Not Found`. It reads `1 field Not Found` for the default source. It is never a number when endpoints cannot be read. | 1 |
| FR-13 | Each step produces its artefact: `analysis.md` with `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, code and tests, `review-report.md`, `verification-report.md`, and `pull-request.md` with `CHANGELOG.md`. The step's row in `docs/sdlc-status.md` shows `approved`, a person's name and a date. The agent never writes those two columns. | 2 |
| FR-14 | A PreToolUse call whose input contains a credential pattern is denied. Test: a GitHub token prefix followed by 36 `x` characters returns deny. | 3 |
| FR-15 | Edit-type tools (Edit, Write, MultiEdit, NotebookEdit) whose input names a hook directory (project or Copilot) or a Claude Code settings file are denied. Reads are allowed. Bash is not covered (D-6). | 3 |
| FR-16 | A git push that uses a force option, in either its long or short form, is denied. A normal push is not. | 3 |
| FR-17 | Each PostToolUse call appends one JSON line to `.sdlc/audit.log` with time, event and tool name. It stores no tool input. | 3 |
| FR-18 | Hooks fail open: malformed input returns `{}` (allow). SessionStart adds the gate status to the context. | 3 |
| FR-19 | Run `npm test`, `npm run test:e2e`, `npm run build` and `npm run deploy:local`. Record command, exit code, output and UTC time. A passing `/api/health` is required for the deploy. | 4 |
| FR-20 | The test counts (53 and 11) are targets. The report states the counts printed by the commands and marks a mismatch rather than adjusting it. | 4 |
| FR-21 | The model name in the evidence is the one observed in the session or from `codemie profile status`, else "not observed". | 4 |

## Non-functional requirements

- NFR-1: Node.js 22.5+ with the standard library at runtime, no Python. Test: `package.json` has no `dependencies`.
- NFR-2: Fail safe. Invalid input produces no output, and writes are atomic.
- NFR-3: The server listens on loopback only. It checks Host and Origin, requires JSON for POST, limits bodies to 4096 bytes, and sends the CSP and `nosniff` headers.
- NFR-4: No secret in the document, API responses, errors, history, UI, audit log, or evidence files.
- NFR-5: Source text is rendered as text, never HTML. The web code uses no `innerHTML` or `eval`.
- NFR-6: The same source gives a byte-identical file.
- NFR-7: Each FR has a test, and each security control has a test that fails when the control is removed.
- NFR-8: History keeps 500 runs and falls back to memory when `node:sqlite` is unavailable.
- NFR-9: The documents have no placeholder text, and every result comes from a command run in the session.

## Decisions (accepted with step 1)

- D-1 (Q1): the SUP-1 rules plus the SUP-31 refinements.
- D-2 (Q2): proof run with no new feature.
- D-3 (Q3): keep the keyword secret rule.
- D-4 (Q5): evidence goes in `docs/verification-report.md` and `docs/verification/codemie-<timestamp>/`.
- D-5 (Q6): only an observed model name.
- D-6 (Q4): the hook scope is edit-type tools only.
- D-7 (Q7): no Jira writes.
- D-8 (Q8): the pull request is optional.
- D-9: duplicate endpoints are kept in source order.
- D-10: extra fields are ignored.
- D-11: line breaks in a value become spaces.

## Out of scope

Fetching live APIs, editing the source, formats other than Markdown, user accounts, production hosting, changing hook or settings files, Confluence publishing, and new product features.

## Traceability

- AC-1: FR-1 to FR-12.
- AC-2: FR-13.
- AC-3: FR-14 to FR-18.
- AC-4: FR-9 and FR-19 to FR-21.
