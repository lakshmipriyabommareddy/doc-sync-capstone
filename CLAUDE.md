# Automated Documentation Sync: Claude Code project memory

This repository generates `docs/API.md` from `sources/billing-api.json` and serves a local web console. It is built through an agentic SDLC. The project is Node.js 22.5+ with the standard library only. There is no Python.

@.github/copilot-instructions.md
@.github/instructions/javascript.instructions.md
@.github/instructions/docs.instructions.md

## Running the SDLC

- Start a session with `codemie-claude` (CodeMie CLI) or `claude` in this folder.
- Run `/run-sdlc SUP-46` (the CodeMie demo ticket) to start or resume the pipeline for a Jira ticket. Use `/approve-step 2` after you have reviewed step 2.
- Each step is run by a subagent in `.claude/agents/`. Skills are in `.claude/skills/`. Both are generated from `.github/agents/` and `.github/skills/`, so edit the Copilot source and run `npm run sync:claude`.
- Human gates are recorded only by the person in `docs/sdlc-status.md`. The agent never approves a step.

## Guards enforced by hooks

`.claude/settings.json` runs `scripts/hooks/claude-hook.mjs`:

- **SessionStart:** adds the gate status from `docs/sdlc-status.md` to the context.
- **PreToolUse:** denies tool calls that contain a credential, edits to `scripts/hooks/`, `.github/hooks/` or `.claude/settings*.json`, and `git push --force`.
- **PostToolUse:** appends one line per tool call to `.sdlc/audit.log`.

The hooks fail open: if the hook itself fails, the call is allowed. Check the audit log to confirm that events are recorded.

## MCP servers

- `atlassian` (Jira and Confluence) uses OAuth. Run `/mcp` in Claude Code and sign in.
- `github` reads the token from the `GITHUB_PAT` environment variable. Set it before starting Claude Code. Never write the token into a file.

## Commands

| Task | Command |
| --- | --- |
| Generate the document | `npm run sync` |
| Unit and integration tests | `npm test` |
| Browser tests | `npm run test:e2e` |
| Build the artefact | `npm run build` |
| Deploy locally | `npm run deploy:local` (stop with `npm run stop:local`) |
| Regenerate Claude files | `npm run sync:claude` |
| Check Claude files are current | `npm run check:claude` |

## Rules

- Show real command output. Do not state a result you did not observe.
- Do not edit `scripts/hooks/`, `.github/hooks/` or `.claude/settings.json` during a pipeline run.
- Never print, store or commit a secret. Source values that look like credentials are shown as `Not Found`.
