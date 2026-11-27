# Demo 2: Cursor

Epic: **SUP-10** (sub-tasks SUP-11 to SUP-25). Same flow and the same human gates as the Copilot demo, driven by Cursor rules, commands and subagents. About 35 to 45 minutes.

## Before the demo (10 minutes, once)

1. Node.js 22.5 or newer, Cursor, Git.
2. `npm install` and `npx playwright install chromium`.
3. File, Open Folder: `agentic-sdlc-doc-sync`.
4. `npm test` must show 40 pass.
5. Cursor Settings, Tools and MCP: the project file `.cursor/mcp.json` lists `atlassian` and `github`. Enable both. `atlassian` signs in through the browser. For `github`, create a fine-grained personal access token (repository contents, pull requests: read and write) and expose it as the environment variable `GITHUB_PAT` before starting Cursor. Never paste the token into chat or a file.
6. `npm run demo:reset:cursor` (gates mapped to SUP-10 sub-tasks), then `git checkout -b demo/cursor`.
7. Open Agent chat. The always-on rule `.cursor/rules/sdlc.mdc` and the 11 subagents in `.cursor/agents/` are picked up from the project.

## The live enhancement (step 5)

Same as the Copilot demo: "Not Found summary badge" in the console header, with a Gherkin scenario and a Playwright test.

## Script

In Agent chat type:

```text
/run-sdlc SUP-10
```

| # | You say / do | Assistant (subagent) | What to show | Human review |
| --- | --- | --- | --- | --- |
| 1 | Answer the clarifying questions | `requirements-analyst` | Jira read through the Atlassian MCP; `docs/requirements.md` | `/approve-step 1 <your name>` |
| 2 | Continue | `architect` | Diagram, REST table, HLD, LLD | `/approve-step 2 <your name>` |
| 3 | Continue | `design-reviewer` (readonly) | D-n findings and decisions | `/approve-step 3 <your name>` |
| 4 | Continue | `planner` | Ordered tasks and blocked-by | `/approve-step 4 <your name>` |
| 5 | Review each diff in the Cursor diff view and accept | `implementer`, `test-automation` | Failing test first, then code, `npm test` | accept diffs, then `/approve-step 5 <your name>` |
| 6 | Continue | `code-reviewer` (readonly) | Probes and the seven-area table | `/approve-step 6 <your name>` |
| 7 | Continue | `verifier`, `deployer` | Tests, Playwright, build, local deploy, health check | `/approve-step 7 <your name>` |
| 8 | Continue | `pr-author` | PR description and changelog; PR through the GitHub MCP when `GITHUB_PAT` is set | `/approve-step 8 <your name>` |

After each approval show `docs/sdlc-status.md` and the Jira sub-task comment.

## What differs from Copilot

- Cursor has no `.github/hooks` equivalent in this project. The same guards are stated in the rule and enforced by the model; say this openly. The hook script itself is tested (`npm test`).
- Subagents are generated from the Copilot agents with `npm run sync:cursor`, so both tools share one definition. If your Cursor version has no subagents, the command and rule still work with the main agent playing each role in turn.
- Skills referenced by the agents live in `.github/skills/<name>/SKILL.md`; the rule tells Cursor to read them.

## If something fails

| Symptom | Action |
| --- | --- |
| MCP server red in settings | Toggle it off and on; re-run the sign-in. |
| `github` MCP unauthorised | `GITHUB_PAT` was not set when Cursor started; restart Cursor from a shell that has it. |
| `/run-sdlc` not listed | Check `.cursor/commands/` exists in the opened folder. |
| Subagent not found | Run `npm run sync:cursor`, then reload the window. |
