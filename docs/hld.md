# High-Level Design

## Context

```mermaid
flowchart LR
  Maintainer([API maintainer]) -->|npm run sync| CLI
  Maintainer -->|browser| Console[Web console]
  Console -->|REST JSON| Server[HTTP server]
  CLI --> Core[Sync core]
  Server --> Core
  Server --> History[(SQLite history)]
  Core -->|read| Source[[sources/billing-api.json]]
  Core -->|atomic write| Doc[[docs/API.md]]
```

## Building blocks

| Block | Responsibility | Requirements |
| --- | --- | --- |
| Sync core (`src/sync.js`, `redact.js`, `paths.js`, `quality.js`) | Load, validate, redact, render, write, verify | FR-1..FR-8 |
| CLI (`src/cli.js`) | Command line wrapper with exit codes | FR-8 |
| HTTP server (`src/server.js`) | REST API, static files, request hardening | FR-9, NFR-3 |
| History (`src/history.js`, `db/schema.sql`) | Record each sync | FR-11 |
| Web console (`web/`) | Display endpoints, trigger sync, show history | FR-10, NFR-5 |
| Build and deploy (`scripts/`) | Package a `.tgz`, deploy and health-check locally | FR-12 |
| Copilot harness (`.github/`, `scripts/hooks/`, `.mcp.json`) | Agents, skills, instructions, hooks and MCP access that drive the SDLC | SUP-9 |

## Key decisions

1. One sync core shared by the CLI and the server, so both behave identically.
2. The server never accepts a source path; the output may only be `docs/*.md`.
3. History is optional infrastructure: if SQLite is unavailable the console still works with in-memory history.
4. Node.js standard library only at runtime.

## Deployment view

`npm run build` packs `src/`, `web/`, `db/`, `sources/` into `dist/*.tgz`. `npm run deploy:local` extracts it into `.deploy/` and starts `node src/server.js` on `127.0.0.1:3000`, then checks `/api/health`.
