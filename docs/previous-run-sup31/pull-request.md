# SUP-31: Not Found summary badge and a Cursor-driven SDLC run

## Summary

The Documentation Sync console now shows how many documented fields are `Not Found` in its header (`1 field Not Found` for the default source). The change was built by repeating the full eight-step SDLC in Cursor, with Jira reads and comments through the Atlassian MCP and a recorded human approval for each step. No server change was needed. The badge reads the `notFound` arrays that `GET /api/endpoints` already returns.

## Changes Made

- `web/index.html`, `web/app.js`, `web/styles.css`: badge `data-testid="not-found-badge"`. Count is the sum of the `notFound` array lengths (design review D1). Wording: `0 fields`, `1 field`, `N fields Not Found`. If the endpoints cannot be read it shows `Not Found count unavailable` with `data-state="error"` (D3). It is written with `textContent` only.
- `features/documentation-sync.feature`: five new `@ui @FR-13` scenarios.
- `e2e/documentation-sync.spec.js`: five matching Playwright tests, written first and run red before the code.
- `docs/`: analysis, requirements, architecture, HLD, LLD, wireframes, design review, implementation plan, review report, verification report, SDLC gate tracker, and `docs/cursor-showcase.md`.
- `scripts/verify-cursor.mjs`, `scripts/showcase.mjs`: `npm run verify:cursor` and `npm run showcase` write timestamped reports.
- `README.md`, `CHANGELOG.md`: badge and Cursor notes.

## Test Evidence

From `docs/verification-report.md`, 29 Nov 2026:

| Command | Result |
| --- | --- |
| `npm test` | 40 tests, 40 pass, 0 fail |
| `npm run test:e2e` | 11 passed, 0 failed (5 failed before the badge was implemented) |
| `node src/cli.js ... --verify-only` | passed, 2 endpoints, 1 Not Found |
| `npm run build` | `dist/agentic-sdlc-doc-sync-1.0.0.tgz`, sha256 `91c49f8343741cca6964bd53b392a4efc1f0407b88c73b8d915f422463802970` |
| `npm run deploy:local` | health check ok on `http://127.0.0.1:3000/api/health` |
| `npm audit` | 0 vulnerabilities |

## Known Limitations

- This pull request was not opened on GitHub: the GitHub MCP could not be authorized in this run and `GITHUB_PAT` is not set. It is delivered as a patch file instead, `cursor-demo-sup31.patch` (attached to SUP-31). Apply it with `git am cursor-demo-sup31.patch` on the commit `4cc986f`, then open the pull request from this description.
- No inline review comments were posted for the same reason; the review is in `docs/review-report.md`.
- Confluence publishing is not enabled on the site (404); paste-ready text is in `docs/confluence-pages.md`.
- The run was executed by a Cursor Cloud Agent. The Cursor desktop app, its MCP sign-in and its slash commands were not exercised here.
- Requirement decisions 1 to 5 were assumed because the clarifying questionnaire was cancelled; the approver accepted them. Steps 2 to 8 were approved in one message.
- The badge count is covered by browser tests only (review finding R2).

## Reviewer Checklist

- [ ] Requirements FR-1..FR-13 are covered by tests (`docs/verification-report.md` traceability)
- [ ] Security decisions D1..D7 have tests or probes (`docs/design-review.md`, `docs/review-report.md`)
- [ ] No secret appears in code, docs or logs
- [ ] `CHANGELOG.md` updated
