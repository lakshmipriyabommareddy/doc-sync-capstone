# Design review (Cursor run)

Agent: `design-reviewer` (read-only on source code). Input: `docs/architecture.md`, `docs/hld.md`, `docs/lld.md`, `docs/wireframes.md`, `docs/requirements.md`. Checklist: `.github/skills/security-review/SKILL.md`.

## Scope reviewed

The existing server, CLI and console design, and the new Not Found badge (FR-13). Source code was read, not changed.

## Findings

| ID | Severity | Risk | Location | Decision |
| --- | --- | --- | --- | --- |
| D1 | Medium | The LLD says the badge counts table cells whose text is `Not Found`. That depends on display text, and it could drift from the server's own count (`notFoundCount`). | `docs/lld.md` badge section; `web/app.js` | Count from the `notFound` arrays returned by `GET /api/endpoints` (sum of lengths). Same source as the table highlighting. Amend the LLD. |
| D2 | Low | Wording for 0, 1 and many fields is not fixed. | `docs/wireframes.md`, `docs/lld.md` | `0 fields Not Found`, `1 field Not Found`, `N fields Not Found`. |
| D3 | Medium | If `GET /api/endpoints` fails the badge could keep a stale number or show a false `0`. | `web/app.js` `loadEndpoints` | On failure show `Not Found count unavailable` and set `data-state="error"`; never show a number. |
| D4 | Low | The badge must follow the table after each sync, not only on first load. | `web/app.js` `refresh` | Update the badge inside `loadEndpoints`, which `refresh` already calls after every sync. |
| D5 | Low | Meaning must not rely on colour alone. | `web/styles.css` | The text carries the count; colour is extra. Reuse the existing `--nf-bg` and `--nf-text` pair. |
| D6 | Medium | One test for the default source does not prove the control. A hard-coded `1` would pass. | `e2e/`, `features/` | Test three cases: default (1), no Not Found (0), several (2 or more), plus the error case (D3). Each test must fail if the badge logic is removed. |
| D7 | Low | `textContent` only for the badge (XSS). | `web/app.js` | Confirmed in design; add a check in the code review. |

## Security checklist result

| Control | Result |
| --- | --- |
| File writes limited to `docs/*.md`, destination is never the source, atomic write | Design satisfies; covered by existing tests |
| Real-path confinement, no URLs | Design satisfies; covered by `test/paths.test.js` |
| Loopback bind, JSON-only POST, Host and Origin checks, body cap | Design satisfies; covered by `test/server.test.js` and the Playwright cross-site test |
| `textContent` only, CSP `default-src 'self'`, `nosniff` | Design satisfies; the badge must follow it (D7) |
| Secrets become `Not Found`; descriptive auth kept | Design satisfies; covered by `test/redact.test.js` |
| Errors never echo file content | Design satisfies |
| No runtime dependencies | Satisfied |
| Syncs serialised | Satisfied |

## Verdict

Approved with amendments D1, D3 and D6. The badge needs no server change. The amendments are appended to `docs/architecture.md`.
