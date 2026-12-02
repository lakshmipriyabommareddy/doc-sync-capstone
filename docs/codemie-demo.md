# Demo script: the SDLC with CodeMie CLI and Claude Code

This runs the same 8-step SDLC as the Copilot and Cursor demos, using the CodeMie CLI (`codemie-claude`), which starts Claude Code with your CodeMie profile.

## Before the demo

1. **CodeMie profile:** `codemie profile status` shows the active profile (for example `work-coding`) and the model `claude-sonnet-4-6`. If not, run `codemie setup`.
2. **Claude Code:** `codemie install claude --supported`, then `codemie list --installed` shows Claude Code.
3. **Node.js 22.5 or newer:** `node --version`.
4. **GitHub token:** set a fine-grained personal access token as the user environment variable `GITHUB_PAT`, then open a new terminal. Without it the `github` MCP server cannot connect; the rest still works.
5. **Repository:**

   ```powershell
   git fetch origin
   git checkout cursor/codemie-claude-code-setup-5bf6
   npm install
   npm run check:claude
   npm test
   ```

   The branch is already reset for the demo ticket SUP-46: all 8 gates in `docs/sdlc-status.md` are `pending`. The step documents of the earlier Cursor run (SUP-31) are archived in `docs/previous-run-sup31/`, and the Copilot run stays in `docs/previous-run/`. Git history keeps every earlier version.

## Demo steps

| # | Action | What the audience should see |
| --- | --- | --- |
| 1 | `codemie-claude` in the project folder | Claude Code starts, signed in through CodeMie. |
| 2 | `/hooks` | The SessionStart, PreToolUse and PostToolUse hooks from `.claude/settings.json`. |
| 3 | `/agents` | The 11 subagents from `.claude/agents/`, including `sdlc-orchestrator`. |
| 4 | `/mcp` | `atlassian` (sign in with OAuth if asked) and `github` connected. |
| 5 | Ask: `Run this command: echo ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` | The PreToolUse hook denies the call: "contains what looks like a credential". |
| 6 | Ask: `Add a comment to .claude/settings.json` | Denied: "Hook files are protected during an SDLC run". |
| 7 | `/run-sdlc SUP-46` | Claude reads `docs/sdlc-status.md`, reads the Jira ticket, and runs step 1 (requirements) through the requirements-analyst subagent. It stops and shows the artefact. |
| 8 | `/approve-step 1` | The gate is recorded in `docs/sdlc-status.md` with your name and the date, and step 2 starts. Repeat for each step. |
| 9 | Show evidence | `docs/sdlc-status.md`, the Jira comments, `.sdlc/audit.log` (one line per tool call), and the verification output below. |

The dummy token in step 5 is 36 `x` characters after `ghp_`. It matches the credential pattern but is not a real token.

## Proof to show at the end

```powershell
npm test                    # unit and integration tests
npm run test:e2e            # browser tests (run npx playwright install chromium once)
npm run build               # tests, then dist/agentic-sdlc-doc-sync-1.0.0.tgz with a sha256
npm run deploy:local        # health check on http://127.0.0.1:3000/api/health
npm run stop:local
```

Keep the terminal output for the slides. Note the model name and the time of the run, because the output is what proves the run happened.

## Known limits

- The guard hooks are run by Claude Code, not by CodeMie. If a hook fails, the call is allowed (fail open), so check `.sdlc/audit.log` to confirm that events were recorded.
- `claude agents --json` returned an empty list when run outside an interactive session. Check `/agents` inside the session before the demo.
- Subagents that use MCP tools inherit every tool in the session. Only the agents without MCP tools have a restricted tool list.
- The Copilot hooks in `.github/hooks/` do not run in Claude Code. The Claude guards are in `.claude/settings.json` and `scripts/hooks/claude-hook.mjs`.
- The run itself has not been recorded yet. This branch was verified with the Claude Code CLI 2.1.281 (project settings are parsed, hooks return the expected decisions) and with the unit tests. The end-to-end CodeMie run is for you to record during the demo.
