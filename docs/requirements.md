# Requirements: Automated Documentation Sync (web console edition)

Input: Jira SUP-1 (user story) and `docs/analysis.md`. Agent: `requirements-analyst`.

## Goal

Generate `docs/API.md` from the local file `sources/billing-api.json`, never expose secrets, never invent missing details. Provide a CLI, a REST API and a browser console, with a record of each sync.

## Functional requirements

| ID | Requirement | Jira |
| --- | --- | --- |
| FR-1 | Read a local JSON source and write a Markdown reference (defaults: `sources/billing-api.json`, `docs/API.md`). | SUP-2 |
| FR-2 | Document `method`, `path`, `summary`, `auth`, `owner` for every endpoint. | SUP-2 |
| FR-3 | A missing, empty, null, non-string or secret value renders as `Not Found`. The endpoint row is kept. | SUP-3 |
| FR-4 | Keep descriptive auth text (`Bearer token required`). Redact credentials: bearer, basic, JWT, API keys, access tokens, GitHub/AWS/Slack/Stripe tokens, private keys. | SUP-3 |
| FR-5 | An empty `endpoints` array is valid and renders `No endpoints are defined.` | SUP-2 |
| FR-6 | A missing, empty, malformed, API-error or remote-URL source fails with an error and leaves the existing `docs/API.md` unchanged. | SUP-2 |
| FR-7 | Source and destination stay inside the repository root (including through symlinks). The destination may never be the source file. | SUP-3 |
| FR-8 | CLI: `node src/cli.js <source> --out <file> [--verify-only]` with exit code 1 on `SyncError`. A quality check verifies the generated document. | SUP-2 |
| FR-9 | REST API: `GET /api/health`, `GET /api/endpoints`, `GET /api/api-md`, `GET /api/history`, `POST /api/sync`. | SUP-5 |
| FR-10 | Web console: endpoints table with Not Found badges, Sync now button with clear success or error, Markdown preview, recent history. | SUP-4 |
| FR-11 | Each sync (success or failure) is recorded: time, status, endpoints, Not Found count, error message. | SUP-6 |
| FR-12 | `npm run build` produces a deployable `.tgz`; `npm run deploy:local` serves it on `127.0.0.1:3000`. | SUP-7 |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Node.js standard library only at runtime; no Python. |
| NFR-2 | Fail safe: invalid input produces no output. Output is written atomically. |
| NFR-3 | The server listens on loopback only and only changes `docs/*.md` files. |
| NFR-4 | No secret appears in the document, API responses, error messages, history or UI. |
| NFR-5 | Source text is never rendered as HTML. |
| NFR-6 | Deterministic output for the same source. |
| NFR-7 | Every acceptance criterion has a Gherkin scenario and an automated test. |

## Clarifications / Decisions

| # | Question | Decision |
| --- | --- | --- |
| 1 | Keep or omit an endpoint whose `owner` is null or empty? | Keep it; `owner` shows `Not Found`. |
| 2 | Fetch live endpoints over HTTP, or local JSON only? | Local JSON only. |
| 3 | What happens to an existing `docs/API.md` when the source is bad? | Left untouched; an error is reported. |
| 4 | Keep descriptive auth text and redact real tokens? | Yes. |
| 5 | May the web console choose arbitrary output files? | No. The console always uses the defaults; the API only accepts `docs/*.md`. |
| 6 | Is a database required? | A small SQLite history is enough; the console must still work if SQLite is unavailable. |

Decisions 1-4 come from the user story's own questions and decisions 5-6 from the analysis. They were applied by the ticket owner's delegate and are open for confirmation.

## Not Found rule

A value is rendered as `Not Found` when it is missing, null, empty, whitespace-only, not a string, or contains a secret. No other substitute text is ever written.

## Out of scope

HTTP fetching of live APIs, editing the source, formats other than Markdown, user accounts, production hosting.
