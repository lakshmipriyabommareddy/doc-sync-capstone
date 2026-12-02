# Automated Documentation Sync (Agentic SDLC capstone)

Generates `docs/API.md` from `sources/billing-api.json`, shows it in a local web console, and was built through an agentic SDLC driven by GitHub Copilot custom agents, skills, hooks and MCP (Atlassian, GitHub), and repeated in Cursor with rules, commands and subagents. Node.js standard library only; no Python.

## Rules implemented

- Every endpoint documents `method`, `path`, `summary`, `auth`, `owner`.
- A missing, empty or credential-like value is written as `Not Found`; `Bearer token required` is kept.
- An empty endpoint list writes `No endpoints are defined.`
- The console header shows a badge with the number of fields shown as `Not Found` (`1 field Not Found` for the default source, `Not Found count unavailable` if the endpoints cannot be read).
- A bad source (missing, empty, malformed, remote URL, outside the repository) fails and leaves the old document untouched.

## Quick start

Requires Node.js 22.5 or newer.

```bash
npm run sync                  # generate docs/API.md
npm start                     # console on http://127.0.0.1:3000
npm test                      # 66 unit and integration tests
npx playwright install chromium && npm install && npm run test:e2e
npm run build                 # tests + dist/agentic-sdlc-doc-sync-1.0.0.tgz
npm run deploy:local          # extract to .deploy/ and serve with a health check
npm run stop:local
```

## Layout

| Path | Purpose |
| --- | --- |
| `src/` | Sync core, CLI, history, HTTP server |
| `web/` | Console (HTML, CSS, JS) |
| `db/schema.sql` | SQLite schema |
| `test/`, `features/`, `e2e/` | Node tests, Gherkin scenarios, Playwright tests |
| `scripts/` | Build, local deploy, stop, Copilot hook handler |
| `docs/` | One artefact per SDLC step plus HLD, LLD, wireframes, deployment |
| `.github/` | Agents, skills, instructions, prompt and hooks |
| `.mcp.json`, `.vscode/mcp.json` | MCP servers for Atlassian and GitHub |

## Running the SDLC in VS Code (GitHub Copilot)

1. Open this folder in VS Code with GitHub Copilot Chat in Agent mode.
2. Start the MCP servers `atlassian` and `github` (Chat, Tools, MCP) and sign in. Confluence tools work only if Confluence is enabled on your Atlassian site.
3. Run the prompt `/run-sdlc` and enter the Jira key, or pick the `sdlc-orchestrator` agent.
4. After each step, review the artefact and answer "approve step N, <your name>". Progress is in `docs/sdlc-status.md`.

## Running the SDLC with CodeMie CLI (Claude Code)

1. Install CodeMie CLI, run `codemie setup` (profile `work-coding`, model `claude-sonnet-4-6`) and `codemie install claude --supported`.
2. From this folder, run `codemie-claude`. The project memory is in `CLAUDE.md`; the subagents, skills and slash commands are in `.claude/`.
3. Run `/run-sdlc SUP-46` (the CodeMie demo ticket), and approve each step with `/approve-step <n>`.
4. Hooks in `.claude/settings.json` apply the same guards as the Copilot hooks. After editing `.github/agents/` or `.github/skills/`, run `npm run sync:claude`.

Step-by-step demo: `docs/codemie-demo.md`.

## Security notes

See `docs/design-review.md` (D1-D10) and `docs/review-report.md` (F1-F6). Known limitations are in `docs/pull-request.md`.

## Demos

- `docs/demo-copilot.md`: GitHub Copilot (VS Code) demo script.
- `docs/demo-cursor.md`: Cursor demo script (`.cursor/` holds the rule, commands, MCP file and subagents).
- Copilot demo runs on Jira **SUP-1**, Cursor demo on **SUP-31**. `npm run demo:reset` (Copilot) or `npm run demo:reset:cursor` archives the step documents and resets the gates; `npm run demo:restore` brings them back.
- `npm run sync:cursor` regenerates `.cursor/agents/` from `.github/agents/`.
