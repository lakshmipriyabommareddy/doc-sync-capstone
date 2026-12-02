# Code review report (Cursor run)

Agent: `code-reviewer` (edits only this file). Change reviewed: commit `f8982d8` on `demo/cursor` (Not Found summary badge: `web/index.html`, `web/app.js`, `web/styles.css`, Gherkin scenarios, Playwright tests, README). Requirements: FR-13, NFR-4, NFR-5, NFR-7.

## Probes run

| # | Probe | Command or method | Result |
| --- | --- | --- | --- |
| P1 | Traversal out path | `node src/cli.js sources/billing-api.json --out ../../etc/evil.md` | `Path escapes repository root`, exit code 1 |
| P2 | Remote URL as source | `node src/cli.js http://example.com/x.json` | `Remote API URLs are out of scope`, exit code 1 |
| P3 | Secrets in summary and auth (JWT-style bearer, GitHub token) | CLI sync of a probe source | Both fields written as `Not Found`; no `eyJ` or `ghp_` text in the output |
| P4 | Badge count equals the server count | Sum of `notFound` lengths from `GET /api/endpoints` against `notFoundCount` from `POST /api/sync` | 1 and 1 |
| P5 | Cross-origin POST | `Origin: http://evil.example` | 403 |
| P6 | Output outside `docs/` through the API | `out: "../escape.md"` | 400 |
| P7 | Content Security Policy | `GET /` | `default-src 'self'` |
| P8 | Badge colour contrast (WCAG AA needs 4.5 for this text size) | Computed from the colours in `web/styles.css` | loading 5.43, ok 4.74, error 6.13, warn 6.32; all pass |
| P9 | Unsafe DOM APIs in `web/` | search for `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, `document.write` | none |
| P10 | Dependency audit | `npm audit` | 0 vulnerabilities |
| P11 | Python files | `find . -name "*.py"` | none |
| P12 | Secrets in the diff | search for token and password patterns | none |

## Seven areas

| Area | Result | Notes |
| --- | --- | --- |
| Correctness | Pass | The badge sums the server's `notFound` arrays (D1), so it matches `notFoundCount` (P4). Wording for 0, 1 and N is correct. The default source gives `1 field Not Found`. |
| Security | Pass | Badge uses `textContent` and `dataset` only (P9). CSP, Origin check and path confinement still hold (P1, P5, P6, P7). |
| Error handling | Pass | If the request fails or the response has no `notFound`, the badge shows `Not Found count unavailable` with `data-state="error"` and never a number (D3); the endpoints error message still appears. |
| Test coverage | Pass with note | Five Playwright tests cover default, zero, several (including a redacted secret), follows-a-sync and unavailable. They were run red first (5 failed) and then green (11 passed). The counting rule has no standalone unit test because `web/app.js` runs only in a browser. See finding R2. |
| Code clarity | Pass | One small function with a single responsibility; names match the requirement. |
| DRY | Pass | The `notFound` data is reused from the table logic; no second source of truth. |
| Dependency safety | Pass | No new dependency (P10). |

## Findings

| ID | Severity | File and line | Finding | Recommendation | Must fix before merge |
| --- | --- | --- | --- | --- | --- |
| R1 | Low | `web/index.html` line 16 | The badge has `role="status"` and the page already has a status line with `aria-live`. Screen readers may announce both after a sync. | Acceptable for the demo. Remove `role="status"` from the badge if announcements feel noisy. | No |
| R2 | Low | `web/app.js` lines 6 to 15 | The counting rule is tested only through the browser. | Move the count into a small shared module if more UI logic is added. | No |
| R3 | Info | `web/app.js` `loadEndpoints` | `loadEndpoints` is called on load and after each sync. The button is disabled during a sync, so requests do not overlap and a stale response cannot overwrite a newer one. | None. | No |

## Verdict

Approved. No finding must be fixed before merge. R1 and R2 are optional improvements.

GitHub MCP was not available in this run (authorization was not granted), so no inline review comments were posted to a pull request.
