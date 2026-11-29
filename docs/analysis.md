# Analysis: gaps and open questions (Cursor run)

Inputs read through the Atlassian MCP: epic SUP-31, its 14 sub-tasks (SUP-32 to SUP-45), the acceptance criteria of SUP-32 and the setup comment on SUP-31. The epic links no Confluence page, and Confluence returns 404 on this site, so no Confluence input was available.

Baseline: the Node.js documentation sync (`src/`, `web/`, `test/`, `e2e/`) built in the earlier run. This run is a repeat of the full SDLC with Cursor, with the human gates recorded in `docs/sdlc-status.md`.

## What the epic already states

| Topic | Statement in SUP-31 |
| --- | --- |
| Input and output | Reads `sources/billing-api.json`, writes `docs/API.md` |
| Fields | method, path, summary, auth, owner per endpoint |
| Missing or credential-like value | `Not Found`; `Bearer token required` is kept |
| Empty endpoint list | `No endpoints are defined.` |
| Bad source | Fails and leaves the old document untouched |
| Delivery | Local web console, REST API, SQLite history |
| Live enhancement (E8) | `Not Found` summary badge in the console header, Gherkin scenario, Playwright test |

## Gaps

| ID | Gap | Question asked | Assumed answer |
| --- | --- | --- | --- |
| G1 | The secret rule names the auth field only by example | Does it apply to summary and owner too? | Yes, to all five fields (Decision 1) |
| G2 | Endpoint order is not stated | Source order or sorted? | Source order (Decision 2) |
| G3 | "A bad source fails" does not say what a bad source is, or how failure is reported | Which inputs fail, and with what exit code? | Missing, empty, malformed, oversized or wrong-shape source; non-zero exit and a clear message (Decision 3) |
| G4 | History size is not stated | How long is history kept? | Last 500 runs; memory fallback if SQLite is unavailable (Decision 4) |
| G5 | The badge count is not defined | What counts as one "field Not Found"? | Each endpoint field rendered as `Not Found` counts once (Decision 5) |
| G6 | No Confluence page is linked and Confluence is not enabled | Where do FRD, Architecture, Design and Wireframes live? | In the repo; paste-ready text in `docs/confluence-pages.md` (limitation) |

The questions were sent to the person in one batch. The questionnaire was cancelled, so the recommended answers were applied as assumptions. They are open for confirmation at the step 1 approval.

## Constraints

- No Python anywhere. Node.js standard library only at runtime. Playwright is a dev dependency used for E2E tests only.
- Jira access goes through the Atlassian MCP. GitHub pull requests need `GITHUB_PAT`, which is not set in this run (see step 8).
- Each step needs a human approval before the next one starts.
