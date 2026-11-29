# Cursor showcase: agents, commands, rules, skills, MCP and results

Generated: 29 Nov 2026, 9:30:40 pm (IST) on linux, Node.js v22.23.4. Re-create it with `npm run showcase -- --full`.

## 1. Subagents (`.cursor/agents/`)

In Cursor: Agent chat, mention a role by name or let `/run-sdlc` call them. Generated from `.github/agents/` with `npm run sync:cursor`.

| Step | Subagent | Read only | What it does |
| --- | --- | --- | --- |
| 1 | `requirements-analyst` | no | Step 1: reads the Jira story and Confluence page, asks clarifying questions, and writes docs/requirements.md |
| 2 | `architect` | no | Step 2: designs the architecture, writes docs/architecture.md with a component diagram, technology choices and data flow |
| 3 | `design-reviewer` | yes | Step 3: senior reviewer that challenges the architecture and writes docs/design-review.md; read-only on source code |
| 4 | `planner` | no | Step 4: turns the approved design into a dependency-ordered task list in docs/impl-plan.md |
| 5 | `implementer` | no | Step 5: implements the approved plan task by task with tests first; asks for approval before each batch of changes |
| 5 | `test-automation` | no | Writes Gherkin scenarios and Playwright tests from the requirements and runs them |
| 6 | `code-reviewer` | yes | Step 6: reviews the change across seven areas and writes docs/review-report.md; read-only on source code |
| 7 | `verifier` | yes | Step 7: runs unit, integration and browser tests, checks the generated document quality, writes docs/verification-report.md |
| 7 | `deployer` | no | Builds the deployable artefact and deploys it locally, then checks health |
| 8 | `pr-author` | no | Step 8: writes the pull request description and changelog and opens the pull request |
| all | `sdlc-orchestrator` | no | Runs the 8-step agentic SDLC for a Jira ticket, delegating each step to a specialist agent and stopping at every human gate |

## 2. Commands / prompts

| Where | Name | Purpose |
| --- | --- | --- |
| Cursor: type `/approve-step` in Agent chat | `.cursor/commands/approve-step.md` | I approve the SDLC step I name after this command, with my name. Record the status `approved`, my name and today's date in `docs/sdlc-status.md`, add a Jira comment on the matching sub-task through the Atlassian MCP, and then start the next step. |
| Cursor: type `/run-sdlc` in Agent chat | `.cursor/commands/run-sdlc.md` | Run the Automated Documentation Sync SDLC for the Jira ticket I give you after this command (default: SUP-31). |
| Copilot: `/run-sdlc` | `.github/prompts/run-sdlc.prompt.md` | Run the agentic SDLC for a Jira story, with a human gate after every step |

## 3. Rules (`.cursor/rules/`)

In Cursor: Settings, Rules.

| Rule | Always on | Description |
| --- | --- | --- |
| `javascript.mdc` | no | JavaScript conventions for src, web, scripts, tests |
| `sdlc.mdc` | yes | Agentic SDLC rules and human gates for the Documentation Sync project |

## 4. Skills (`.github/skills/`)

The always-on rule tells Cursor to read the relevant skill before a step.

| Skill | Used for |
| --- | --- |
| `gherkin-playwright` | Write Gherkin scenarios and matching Playwright tests for the web console. Use when adding or changing UI behaviour. |
| `jira-intake` | Read a Jira story and its comments, find gaps, and ask clarifying questions before requirements are written. Use in step 1. |
| `pr-template` | Pull request description template for this repository. Use in step 8. |
| `sdlc-pipeline` | The 8-step agentic SDLC for the Documentation Sync project, with the artefact, specialist agent and human gate for each step. Use when running or resuming the SDLC. |
| `security-review` | Security checklist for the local documentation sync server and CLI. Use in the design review and the code review. |

## 5. MCP servers (`.cursor/mcp.json`)

In Cursor: Settings, Tools and MCP.

| Server | URL | Sign-in |
| --- | --- | --- |
| `atlassian` | https://mcp.atlassian.com/v2/mcp | browser sign-in on first use |
| `github` | https://api.githubcopilot.com/mcp/ | token in environment variable `GITHUB_PAT` (never stored in the file) |

### Live MCP results (29 Nov 2026, Cursor Cloud Agent session)

| Server | Operation | Result | Evidence |
| --- | --- | --- | --- |
| atlassian | Read issue SUP-31 | PASS | Epic returned with description and labels |
| atlassian | Search sub-tasks (parent = SUP-31) | PASS | 14 sub-tasks, SUP-32 to SUP-45 |
| atlassian | Read SUP-32 and comments on SUP-31 | PASS | Acceptance criteria and setup comment returned |
| atlassian | Add comment on SUP-45 | PASS | Comment 10030 |
| atlassian | Add gate comments on SUP-32 to SUP-38 (steps 1 to 6) | PASS | Comments 10031 to 10039; each records approver, date and artefact |
| atlassian | Add closing comments on SUP-39 to SUP-45 and SUP-31 (steps 7 and 8, epic summary) | PASS | Posted at the end of the run |
| atlassian | Attach zip to SUP-31 | PASS | Attachments 10006 and 10007 |
| atlassian | Transition SUP-32 to SUP-38 and SUP-40 to SUP-43 to Done | PASS | 11 issues moved with transition 61. SUP-39, SUP-44, SUP-45 and SUP-31 left open |
| github | Authorize and list tools (4 attempts) | NOT RUN | Authorization was not granted in this session and GITHUB_PAT is not set. The pull request is delivered as cursor-demo-sup31.patch instead of a GitHub pull request. |

## 6. SDLC gates (`docs/sdlc-status.md`)

| # | Step | Agent | Artefact | Jira | Status | Approver | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Requirements | `requirements-analyst` | `docs/analysis.md`, `docs/requirements.md` | SUP-32 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 2 | Architecture | `architect` | `docs/architecture.md` | SUP-33 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 3 | Design review | `design-reviewer` | `docs/design-review.md` | SUP-34 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 4 | Implementation plan | `planner` | `docs/impl-plan.md` | SUP-35 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 5 | Implementation | `implementer` | code, tests, features, e2e | SUP-36, SUP-37, SUP-41 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 6 | Review | `code-reviewer` | `docs/review-report.md` | SUP-38 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 7 | Verify | `verifier` | `docs/verification-report.md` | SUP-42, SUP-40, SUP-43 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |
| 8 | Pull request | `pr-author` | `docs/pull-request.md`, `CHANGELOG.md` | SUP-44 | approved | LakshmiPriya BommaReddy | 29 Nov 2026 |

## 7. Test and build results

| Check | Result |
| --- | --- |
| Unit and integration tests | PASS: 40 pass, 0 fail |
| Playwright browser tests | PASS: 11 passed, 0 failed |
| Build and package | PASS: dist/agentic-sdlc-doc-sync-1.0.0.tgz, sha256 02d17eb7d8c4979ec6b277b4520e20580b5a849f873299f0c42e68bd16ceeb2d |
| Local deploy | PASS: http://127.0.0.1:3000/api/health |

## 8. What to show in Cursor

1. Open the folder `agentic-sdlc-doc-sync` in Cursor and open this file.
2. Settings, Rules: `sdlc.mdc` is on. Settings, Tools and MCP: enable `atlassian` and sign in.
3. Agent chat: type `/` and pick `run-sdlc`, then enter `SUP-31`.
4. After each step read the artefact, then type `/approve-step N <your name>`; show `docs/sdlc-status.md` and the Jira sub-task comment.

## 9. Command output

### npm test

```
ok 40 - quality check fails for a tampered document
  ---
  duration_ms: 0.881294
  type: 'test'
  ...
1..40
# tests 40
# suites 0
# pass 40
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 348.024226
```

### npm run test:e2e

```

  ✓   1 e2e/documentation-sync.spec.js:12:3 › Documentation Sync Console › Scenario: Not Found cells are highlighted (162ms)
  ✓   2 e2e/documentation-sync.spec.js:21:3 › Documentation Sync Console › Scenario: Maintainer syncs from the web console (154ms)
  ✓   3 e2e/documentation-sync.spec.js:31:3 › Documentation Sync Console › Scenario: Invalid source shows an error and is logged (156ms)
  ✓   4 e2e/documentation-sync.spec.js:41:3 › Documentation Sync Console › Scenario: Not Found summary badge for the default source (105ms)
  ✓   5 e2e/documentation-sync.spec.js:46:3 › Documentation Sync Console › Scenario: Badge shows zero when every field is present (111ms)
  ✓   6 e2e/documentation-sync.spec.js:52:3 › Documentation Sync Console › Scenario: Badge counts every Not Found field, including redacted secrets (108ms)
  ✓   7 e2e/documentation-sync.spec.js:62:3 › Documentation Sync Console › Scenario: Badge follows the table after a sync (157ms)
  ✓   8 e2e/documentation-sync.spec.js:70:3 › Documentation Sync Console › Scenario: Badge never shows a number when the endpoints cannot be read (92ms)
  ✓   9 e2e/documentation-sync.spec.js:78:3 › Documentation Sync Console › Scenario: Source content is rendered as text, not HTML (112ms)
  ✓  10 e2e/documentation-sync.spec.js:91:3 › Documentation Sync Console › Scenario: Cross-site sync requests are refused (14ms)
  ✓  11 e2e/documentation-sync.spec.js:98:3 › Documentation Sync Console › Scenario: security headers are present (6ms)

  11 passed (1.8s)
```

### npm run build

```
> agentic-sdlc-doc-sync@1.0.0 build
> node scripts/build.mjs

syntax ok: 9 files
unit and integration tests ok
artefact: dist/agentic-sdlc-doc-sync-1.0.0.tgz
sha256: 02d17eb7d8c4979ec6b277b4520e20580b5a849f873299f0c42e68bd16ceeb2d
```

### npm run deploy:local

```
> agentic-sdlc-doc-sync@1.0.0 deploy:local
> node scripts/deploy-local.mjs

Deployed agentic-sdlc-doc-sync-1.0.0.tgz to .deploy/
Health check ok: http://127.0.0.1:3000/api/health
Console: http://127.0.0.1:3000
Stop with: npm run stop:local
```
