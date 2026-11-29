# Architecture (Cursor run)

Agent: `architect`. Input: `docs/requirements.md` (FR-1 to FR-13, NFR-1 to NFR-8, decisions 1 to 8). Detail: `docs/hld.md`, `docs/lld.md`, `docs/wireframes.md`.

## Components

```mermaid
flowchart LR
  subgraph Browser
    UI[web/ index.html, app.js<br/>Not Found badge]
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
  UI -->|fetch /api/endpoints, /api/sync| SRV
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

| Component | Responsibilities | Requirements |
| --- | --- | --- |
| `src/redact.js` | The only place a source value becomes document text (`displayValue`): Not Found rule, secret patterns, allow-list for descriptive auth. | FR-3, FR-4, NFR-4, NFR-5 |
| `src/paths.js` | Reject URLs, resolve symlinks, keep paths under the repository root, forbid destination equal to source. | FR-7, NFR-3 |
| `src/sync.js` | Load and validate the source (size, JSON, shape), describe endpoints in source order, render Markdown, write atomically. Empty list gives `No endpoints are defined.` | FR-1, FR-2, FR-5, FR-6, FR-11, NFR-2, NFR-6 |
| `src/quality.js` | Re-read the output and compare it with the source. | FR-8 |
| `src/history.js` | Record and list the last 500 runs; SQLite through `node:sqlite`, memory fallback. | FR-11, NFR-8 |
| `src/server.js` | REST API, static files, loopback bind, Host and Origin checks, security headers, serialised sync queue. | FR-9, NFR-3 |
| `src/cli.js` | Command line entry point and exit codes. | FR-8 |
| `web/` | Browser console: endpoint table, Sync now, Markdown preview, history, Not Found badge (FR-13). Builds DOM with `textContent` only. | FR-10, FR-13, NFR-5 |

Only `web/app.js` changes for FR-13. The badge reads `GET /api/endpoints`, which already returns the Not Found field names, so no new endpoint is added.

## Technology choices

- Node.js 22.5+, ES modules, standard library only at runtime (`node:http`, `node:fs`, `node:util`, `node:sqlite`, `node:test`). No Python anywhere (NFR-1).
- SQLite because it is a single file, needs no service, and ships with Node 22.5+. If it cannot load, history moves to memory (NFR-8).
- Plain HTML, CSS and JavaScript for the console: nothing to build, nothing to patch.
- Playwright as a dev dependency for browser tests only.

## Data flow

1. The console or the CLI asks for a sync.
2. `paths.js` rejects URLs and resolves both paths inside the root.
3. `sync.js` loads and validates the JSON, renders every value through `displayValue`, writes a temp file and renames it over `docs/API.md`.
4. `quality.js` re-reads the output and checks it.
5. The server records the run in `history.js` and returns the report.
6. The console refreshes the table, the Markdown preview, the history and the badge.

## Error handling

Every expected failure raises `SyncError` before the write step (FR-6). The server maps it to HTTP 400 with `{ "error": "..." }`; the CLI exits with code 1. The error message never contains a secret (NFR-4). A failed sync leaves `docs/API.md` unchanged.

## REST API

| Method and path | Purpose | Response |
| --- | --- | --- |
| `GET /api/health` | Liveness | `{ "status": "ok" }` |
| `GET /api/endpoints` | Endpoints as they will be documented, with the Not Found field names | JSON array of endpoints |
| `GET /api/api-md` | Current `docs/API.md` text | Markdown; 404 when absent |
| `GET /api/history` | Last 20 sync runs | JSON array |
| `POST /api/sync` | Run the sync and the quality check; record history | Report; 400 on a sync error |

All API routes answer only on loopback, with Host and Origin checks and a JSON-only body for `POST` (NFR-3).

## Decisions carried into the design

| Decision (requirements) | Where it is applied |
| --- | --- |
| 1. Secret rule on all five fields | `redact.js` `displayValue` is called for every field |
| 2. Source order | `sync.js` keeps the array order; no sort |
| 3. Bad source: error, non-zero exit, old file kept | `sync.js` validation before write; `cli.js` exit 1 |
| 4. Last 500 runs, memory fallback | `history.js` `MAX_RUNS` and dynamic `node:sqlite` import |
| 5. Badge counts each Not Found field once | `web/app.js` counts `Not Found` cells in the `/api/endpoints` result |
| 8. Console uses the default paths only | `server.js` fixed defaults; `out` limited to `docs/*.md` |

## Traceability

| Requirement | Component |
| --- | --- |
| FR-1, FR-2, FR-5, FR-6, FR-11 | `sync.js`, `history.js` |
| FR-3, FR-4 | `redact.js` |
| FR-7 | `paths.js` |
| FR-8 | `cli.js`, `quality.js` |
| FR-9 | `server.js` |
| FR-10, FR-13 | `web/` |
| FR-12 | `scripts/build.mjs`, `scripts/deploy-local.mjs` |
| NFR-1 to NFR-8 | as listed in the component table |

## Design review amendments

Applied after `docs/design-review.md` (D1 to D7).

1. **Badge count (D1):** the badge is the sum of the lengths of the `notFound` arrays in `GET /api/endpoints`, not a count of table text. It always equals the server's `notFoundCount`.
2. **Wording (D2):** `0 fields Not Found`, `1 field Not Found`, `N fields Not Found`.
3. **Failure (D3):** if `GET /api/endpoints` fails, the badge shows `Not Found count unavailable` with `data-state="error"` and never a number.
4. **Refresh (D4):** the badge is updated inside `loadEndpoints`, so it follows every sync.
5. **Accessibility (D5):** the text carries the count; colour is extra.
6. **Tests (D6):** default (1), none (0), several (2 or more) and the error case, each failing without the badge logic.
7. **XSS (D7):** `textContent` only.
