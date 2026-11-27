---
name: gherkin-playwright
description: Write Gherkin scenarios and matching Playwright tests for the web console. Use when adding or changing UI behaviour.
---
# Gherkin and Playwright

- One `.feature` file per capability in `features/`. Tag each scenario with the requirement ID and a layer (`@cli`, `@api`, `@ui`).
- Mirror each `@ui` and `@api` scenario in `e2e/*.spec.js`; the test title starts with `Scenario:` and the scenario name.
- Select elements with `data-testid` or roles, never CSS classes alone.
- `e2e/start-server.mjs` creates an isolated temporary repository, so tests never touch the real `docs/`.
- Run `npm run test:e2e`; the HTML report is written to `playwright-report/`.
