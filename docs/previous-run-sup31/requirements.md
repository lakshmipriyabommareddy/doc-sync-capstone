# Requirements: Automated Documentation Sync (Cursor run)

Input: Jira SUP-31 (epic) with sub-task SUP-32, and `docs/analysis.md`. Agent: `requirements-analyst`.

## Goal

Generate `docs/API.md` from the local file `sources/billing-api.json`, never expose a secret, never invent a missing detail. Provide a CLI, a REST API and a browser console, with a record of each sync.

## Functional requirements

| ID | Requirement | Jira |
| --- | --- | --- |
| FR-1 | Read a local JSON source and write a Markdown reference (defaults: `sources/billing-api.json`, `docs/API.md`). | SUP-36 |
| FR-2 | Document `method`, `path`, `summary`, `auth`, `owner` for every endpoint, in source order. | SUP-36 |
| FR-3 | A missing, null, empty, whitespace-only, non-string or secret value in any of the five fields renders as `Not Found`. The endpoint row is kept. | SUP-36 |
| FR-4 | Keep descriptive auth text such as `Bearer token required`. Redact credentials: bearer, basic, JWT, API keys, access tokens, GitHub, AWS, Slack and Stripe tokens, private keys. | SUP-36 |
| FR-5 | An empty `endpoints` array is valid and renders `No endpoints are defined.` | SUP-36 |
| FR-6 | A missing, empty, malformed, oversized, wrong-shape, API-error or remote-URL source fails with a clear error and a non-zero exit code, and leaves the existing `docs/API.md` unchanged. | SUP-36 |
| FR-7 | Source and destination stay inside the repository root, including through symlinks. The destination may never be the source file. | SUP-36 |
| FR-8 | CLI: `node src/cli.js <source> --out <file> [--verify-only]`, exit code 1 on a sync error. A quality check verifies the generated document. | SUP-36 |
| FR-9 | REST API: `GET /api/health`, `GET /api/endpoints`, `GET /api/api-md`, `GET /api/history`, `POST /api/sync`. | SUP-36 |
| FR-10 | Web console: endpoints table with Not Found highlighting, Sync now button with a clear success or error message, Markdown preview, recent history. | SUP-37 |
| FR-11 | Each sync, successful or failed, is recorded: time, status, endpoint count, Not Found count, error message. | SUP-36 |
| FR-12 | `npm run build` produces a deployable `.tgz` with a SHA-256; `npm run deploy:local` serves it on `127.0.0.1:3000` and checks `/api/health`. | SUP-40, SUP-43 |
| FR-13 | Live enhancement (E8): the console header shows a badge `data-testid="not-found-badge"` with the text `N field(s) Not Found`, computed in the browser from `GET /api/endpoints` and written with `textContent`. For the default source it reads `1 field Not Found`. | SUP-37 |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Node.js standard library only at runtime; no Python. |
| NFR-2 | Fail safe: invalid input produces no output. Output is written atomically. |
| NFR-3 | The server listens on loopback only, checks Host and Origin, and only changes `docs/*.md` files. |
| NFR-4 | No secret appears in the document, API responses, error messages, history or UI. |
| NFR-5 | Source text is never rendered as HTML. |
| NFR-6 | Deterministic output: the same source gives the same file. |
| NFR-7 | Every acceptance criterion has a Gherkin scenario and an automated test (unit, integration or Playwright). |
| NFR-8 | History keeps the last 500 runs and falls back to memory if SQLite is unavailable. |

## Clarifications / Decisions

| # | Question | Decision | Status |
| --- | --- | --- | --- |
| 1 | Does the secret rule apply to all five fields? | Yes. Any credential-like value in any field becomes `Not Found`. | Assumed, awaiting confirmation |
| 2 | Order of endpoints in `docs/API.md`? | Same order as the source. | Assumed, awaiting confirmation |
| 3 | What happens on a bad source? | Clear error, non-zero exit code, existing document untouched. | Assumed, awaiting confirmation |
| 4 | How much history is kept? | Last 500 runs, memory fallback. | Assumed, awaiting confirmation |
| 5 | What does the badge count? | Each endpoint field shown as `Not Found` counts once; the default source gives 1. | Assumed, awaiting confirmation |
| 6 | Keep an endpoint whose `owner` is null or empty? | Keep it; `owner` shows `Not Found`. | From the epic |
| 7 | Fetch live endpoints over HTTP? | No. Local JSON only. | From the epic |
| 8 | May the console choose arbitrary output files? | No. The console always uses the defaults; the API accepts only `docs/*.md`. | From the earlier analysis |

Decisions 1 to 5 were applied by the requirements-analyst because the questionnaire was cancelled. The human can change them at the approval step.

## Not Found rule

A value renders as `Not Found` when it is missing, null, empty, whitespace-only, not a string, or contains a secret. No other substitute text is ever written.

## Out of scope

HTTP fetching of live APIs, editing the source, formats other than Markdown, user accounts, production hosting, Confluence publishing (not enabled on the site; paste-ready text in `docs/confluence-pages.md`).

## Limitations of this run

- Confluence returns 404 on `lakshmipriya-bommareddy.atlassian.net`.
- `GITHUB_PAT` is not set, so the GitHub MCP cannot open a pull request.
- The run is executed by a Cursor Cloud Agent, not the Cursor desktop app, so the `/run-sdlc` and `/approve-step` commands are followed from the same instructions.
