# Low-Level Design

## Modules

| Module | Exports | Notes |
| --- | --- | --- |
| `src/errors.js` | `SyncError` | Expected failure; optional `status` used by the server |
| `src/redact.js` | `NOT_FOUND`, `isEmpty`, `containsSecret`, `displayValue` | Single place that decides what may be shown |
| `src/paths.js` | `repositoryRoot`, `resolveWithinRoot` | Real-path confinement of the deepest existing ancestor |
| `src/sync.js` | `loadEndpoints`, `describeEndpoints`, `render`, `syncDocs`, constants | Source limit 1 MiB; temp file plus rename |
| `src/quality.js` | `checkDocumentQuality` | Throws `SyncError` on any defect; returns `{ passed, endpointsChecked, notFoundCount }` |
| `src/history.js` | `openHistory` | `{ mode, record, list, close }`; `mode` is `sqlite` or `memory` |
| `src/server.js` | `createApp` | Returns `{ server, history, listen, close }` |

## Sync algorithm

1. Resolve source and destination inside the repository root; reject URLs and symlink escapes.
2. Reject a missing, oversized, empty, non-JSON or wrongly shaped source (`endpoints` must be an array of objects).
3. Reject a destination equal to the source or a directory.
4. For each endpoint and each of `method`, `path`, `summary`, `auth`, `owner`: `displayValue(value)` returns `Not Found` for non-strings, empty strings and credential-like text, otherwise the trimmed single-line text.
5. Render Markdown, write `output.<pid>.<time>.tmp`, rename over the destination, remove the temp file on failure.
6. `checkDocumentQuality` re-reads the file and checks the heading, every endpoint and field line, secrets and placeholders.

## REST API

| Method and path | Success | Errors |
| --- | --- | --- |
| `GET /api/health` | `200 {status:"ok"}` | |
| `GET /api/endpoints` | `200 {endpoints:[{method,path,summary,auth,owner,notFound[]}]}` | `400` invalid source |
| `GET /api/api-md` | `200 text/markdown` | `404` not generated yet |
| `GET /api/history` | `200 {mode, runs:[{id,startedAt,status,endpoints,notFound,error}]}` | |
| `POST /api/sync` body `{}` or `{out:"docs/x.md"}` | `200 {passed,endpointsChecked,notFoundCount}` | `400` invalid body, source or output; `403` Host/Origin; `415` content type |

Order of checks for `POST`: Host, Origin, Content-Type, body size (4 KiB), JSON shape, output path, then the sync inside a serial queue.

## Data model

```sql
sync_runs(id INTEGER PK, started_at TEXT, status 'ok'|'error', endpoints INTEGER, not_found INTEGER, error TEXT)
```

## UI states

| State | Behaviour |
| --- | --- |
| Loading | Tables empty until the three requests return |
| Empty list | "No endpoints are defined." |
| Source error | `#endpoints-error` shows the message; table empty |
| Syncing | Button disabled, status "Syncing..." |
| Success | Green status, tables and preview refreshed |
| Failure | Red status "Sync failed: ...", history shows an `error` row |
