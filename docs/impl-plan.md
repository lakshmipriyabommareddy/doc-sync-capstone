# Implementation plan (Cursor run)

Agent: `planner`. Input: `docs/architecture.md` (with the design review amendments), `docs/design-review.md`, `docs/requirements.md`. Tests come before the code they cover.

## Tasks

| Task | Description | Files | Jira | Blocked by |
| --- | --- | --- | --- | --- |
| T1 | Add Gherkin scenarios for the badge: default source (1 field), no Not Found (0 fields), several (N fields), counts update after a sync, count unavailable on error | `features/documentation-sync.feature` | SUP-41 | |
| T2 | Write the Playwright tests for T1 and run them; they must fail first because the badge does not exist | `e2e/documentation-sync.spec.js` | SUP-41 | T1 |
| T3 | Add the badge element `data-testid="not-found-badge"` to the header | `web/index.html` | SUP-37 | T2 |
| T4 | Style the badge with the existing Not Found colours; text carries the meaning | `web/styles.css` | SUP-37 | T3 |
| T5 | Add `updateNotFoundBadge` in `loadEndpoints`: sum of the `notFound` array lengths; singular and plural wording; error state shows `Not Found count unavailable` | `web/app.js` | SUP-37 | T3 |
| T6 | Run unit, integration and Playwright tests; all T2 tests must now pass | all | SUP-42 | T4, T5 |
| T7 | Update the README and the wireframes if the wording changed | `README.md`, `docs/wireframes.md` | SUP-39 | T6 |
| T8 | Build, package and deploy locally; record results | `scripts/`, `docs/verification-report.md` | SUP-40, SUP-43 | T6 |

No server or back-end change is needed (SUP-36 is satisfied by the existing 40 tests).

## Definition of done

- Every new scenario has a Playwright test, and each test fails when the badge logic is removed (D6).
- `npm test` shows 40 pass, 0 fail; `npm run test:e2e` shows all pass, including the new tests.
- The badge text for the default source is exactly `1 field Not Found`.
- No `innerHTML` is used; the badge is written with `textContent`.
- `npm run build` produces the `.tgz` and `npm run deploy:local` passes the health check.
- The code review has no open high findings.
- Each step is recorded in `docs/sdlc-status.md` and commented on its Jira sub-task.

## Jira mapping

| Jira | Covers |
| --- | --- |
| SUP-36 | Back end: no change |
| SUP-37 | T3, T4, T5 |
| SUP-41 | T1, T2 |
| SUP-42 | T6 |
| SUP-39 | T7 |
| SUP-40, SUP-43 | T8 |
