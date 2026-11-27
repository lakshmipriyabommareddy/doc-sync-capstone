# Architecture

Agent: `architect`. Input: `docs/requirements.md`.

## Components

```mermaid
flowchart LR
  subgraph Browser
    UI[web/ index.html, app.js]
  end
  subgraph Node[Node.js process]
    SRV[src/server.js<br/>REST API + static files]
    CLI[src/cli.js]
    SYNC[src/sync.js<br/>load, render, atomic write]
    RED[src/redact.js<br/>displayValue]
    PATHS[src/paths.js<br/>root confinement]
    QUAL[src/quality.js]
    HIST[src/history.js<br/>SQLite or memory]
  end
  SRC[(sources/billing-api.json)]
  OUT[(docs/API.md)]
  DB[(data/history.sqlite)]
  UI -->|fetch /api/*| SRV
  SRV --> SYNC
  CLI --> SYNC
  SYNC --> RED
  SYNC --> PATHS
  SRV --> QUAL
  CLI --> QUAL
  SRV --> HIST
  SYNC -->|read| SRC
  SYNC -->|write temp + rename| OUT
  HIST --> DB
```

| Component | Responsibilities |
| --- | --- |
| `src/redact.js` | The only place a source value becomes document text (`displayValue`). |
| `src/paths.js` | Reject URLs, resolve symlinks, keep paths under the repository root. |
| `src/sync.js` | Load and validate the source, describe endpoints, render Markdown, write atomically. |
| `src/quality.js` | Re-read the output and compare it with the source. |
| `src/history.js` | Record and list sync runs (SQLite through `node:sqlite`, memory fallback). |
| `src/server.js` | REST API, static file server, request checks, security headers. |
| `src/cli.js` | Command line entry point. |
| `web/` | Browser console (HTML, CSS, JavaScript, no framework). |

## Technology choices

- Node.js 22+, ES modules, standard library only (`node:http`, `node:fs`, `node:util`, `node:sqlite`, `node:test`).
- SQLite because it is a file, needs no service and ships with Node 22.5+.
- Plain HTML/CSS/JS front end: nothing to build, nothing to patch.
- Playwright (dev dependency) for browser tests; `node:test` for everything else.

## Data flow

1. UI or CLI asks for a sync.
2. `paths.js` rejects URLs and resolves both paths inside the root.
3. `sync.js` loads and validates the JSON, renders every value through `displayValue`, writes a temp file and renames it over `docs/API.md`.
4. `quality.js` checks the written document.
5. The server records the run in `history.js` and answers with the report.
6. The UI refreshes endpoints, Markdown preview and history.

## Error handling

All expected failures raise `SyncError` before the write step; the server maps them to HTTP 400 `{ "error": "..." }` and the CLI to exit code 1.

## REST API

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Liveness: `{ "status": "ok" }` |
| `GET /api/endpoints` | Endpoints as they will be documented, with `notFound` field names |
| `GET /api/api-md` | Current `docs/API.md` text (404 when absent) |
| `GET /api/history` | Last 20 sync runs |
| `POST /api/sync` | Run sync and quality check; records history |

## Design review amendments

Applied after `docs/design-review.md` (D1-D10).

1. **Server hardening (D1, D2, D6, D7):** loopback bind; JSON-only `POST` with Host and Origin checks; fixed default paths with an optional `out` limited to `docs/*.md`; a promise queue serialises syncs; static files are resolved under `web/` with an extension allow-list.
2. **Front end (D3):** DOM built with `textContent`; CSP `default-src 'self'`; `nosniff`.
3. **Redaction (D4):** whole-phrase allow-list for descriptive auth text; Basic and JWT patterns.
4. **Paths (D5):** real-path resolution of the deepest existing ancestor.
5. **History (D8, D10):** dynamic SQLite import with memory fallback; only sanitised messages stored.
6. **Limits (D9):** 1 MiB source cap.
