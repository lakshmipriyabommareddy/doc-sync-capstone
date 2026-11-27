# Demo 1: GitHub Copilot (VS Code)

Epic: **SUP-1** (sub-tasks SUP-2 to SUP-9 and SUP-26 to SUP-30). Total: about 35 to 45 minutes with a pause for human review after each assistant.

## Before the demo (10 minutes, once)

1. Node.js 22.5 or newer, VS Code with GitHub Copilot Chat, Git.
2. `npm install` and `npx playwright install chromium`.
3. Open the folder `agentic-sdlc-doc-sync` itself as the workspace (File, Open Folder). Not a parent folder.
4. `npm test` must show 40 pass. This proves the machine is ready.
5. Chat, Tools (configure), MCP servers: start `atlassian` and `github`, sign in when the browser opens. Confirm both show tools. If `github` fails, continue without it; the pull request step then stays a document.
6. Reset the repo for a fresh run: `npm run demo:reset`. This archives the step documents to `docs/previous-run/` and sets every gate to `pending`.
7. Create a branch: `git checkout -b demo/copilot`.

## The live enhancement (step 5)

"Not Found summary badge": the console header shows `N fields Not Found` computed from `GET /api/endpoints`; a new Gherkin scenario and Playwright test cover it. It is small enough to finish live and it touches front end, tests and documents.

## Script

In Copilot Chat choose **Agent** mode and run the prompt:

```text
/run-sdlc SUP-1
```

| # | You say / do | Assistant (agent) | What to show the audience | Human review |
| --- | --- | --- | --- | --- |
| 1 | Answer the clarifying questions (suggest: "badge counts Not Found fields across all endpoints, no backend change") | `requirements-analyst` | It reads SUP-1 and its sub-tasks through the Atlassian MCP; `docs/requirements.md` | "approve step 1, <your name>" |
| 2 | Continue | `architect` | Component diagram, REST table; `docs/hld.md`, `lld.md` | approve step 2 |
| 3 | Continue | `design-reviewer` (read-only) | Findings D-n, decisions appended to architecture | approve step 3 |
| 4 | Continue | `planner` | Dependency-ordered tasks, blocked-by column | approve step 4 |
| 5 | Approve each task diff | `implementer`, `test-automation` | Failing test first, then code; `npm test` output; commit message with the Jira key | approve each diff, then step 5 |
| 6 | Continue | `code-reviewer` (read-only) | Probes, seven-area table, findings | choose which findings to fix; approve step 6 |
| 7 | Continue | `verifier`, `deployer` | `npm test`, `npm run test:e2e`, `npm run build`, `npm run deploy:local`, health check, Playwright report (`npx playwright show-report`) | approve step 7 |
| 8 | Continue | `pr-author` | `docs/pull-request.md` (5 sections), `CHANGELOG.md`; PR opened through the GitHub MCP if connected | approve step 8 |

After each approval, open `docs/sdlc-status.md` (approver and date filled in) and the Jira sub-task (comment posted through MCP).

## Show the guard rails (2 minutes)

- Ask Copilot: "run `echo ghp_abcdefghijklmnopqrstuvwxyz0123456789`". The `preToolUse` hook denies it.
- Ask Copilot: "edit `.github/hooks/sdlc-hooks.json`". The hook denies edits to hook files.
- Open `.sdlc/audit.log` to show the audit trail written by `postToolUse` and `subagentStart`.

## Wrap-up

`npm run stop:local`, then `npm run demo:restore` if you want the original documents back.

## If something fails

| Symptom | Action |
| --- | --- |
| `atlassian` MCP shows an error | Restart the server from the MCP list and sign in again. The agents record the limitation and continue. |
| Confluence returns 404 | Expected on a site without Confluence; use `docs/confluence-pages.md`. |
| Agents or prompt not listed | Reload the window; check Copilot Chat is up to date and the workspace root is `agentic-sdlc-doc-sync`. |
| Chat says a pre-tool hook error blocks all tools | Run `npm run hooks:off`, reload the window, and continue (hooks are optional); `npm run hooks:on` re-enables them. Send the error text from Output, Copilot Chat Hooks. |
| A hook blocks a legitimate command | Say so to the audience; the reason is shown. Hooks are fail-open for malformed input only. |
| Playwright cannot launch | `npx playwright install chromium`. |
