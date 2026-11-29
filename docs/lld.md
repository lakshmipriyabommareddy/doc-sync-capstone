# Low-level design (Cursor run)

Input: `docs/architecture.md`, `docs/hld.md`. Agent: `architect`. No code is written in this step.

## Module interfaces

| Module | Export | Behaviour |
| --- | --- | --- |
| `src/redact.js` | `displayValue(value)` | Returns the value as safe text, or `Not Found` for missing, null, empty, whitespace-only, non-string or secret values. Keeps allow-listed phrases such as `Bearer token required`. |
| `src/paths.js` | `resolveWithinRoot(relPath, root)` | Rejects URLs; resolves the deepest existing ancestor with `realpath`; throws `SyncError` if outside the root. |
| `src/sync.js` | `loadSource(path)`, `describeEndpoints(source)`, `renderDocument(endpoints)`, `syncDocument({ source, out })` | Validates the source, returns endpoints in source order, renders Markdown (empty list gives `No endpoints are defined.`), writes atomically (temp file in the same folder, then rename). |
| `src/quality.js` | `checkDocument(outPath, source)` | Re-reads the output; checks headings, endpoint rows and absence of secrets. |
| `src/history.js` | `openHistory(options)`, `recordRun(run)`, `listRuns(limit)` | SQLite table `sync_runs`; keeps the newest 500 rows; memory array as fallback. Stores sanitised messages only. |
| `src/server.js` | `createServer(options)` | Routes listed in `docs/architecture.md`; loopback bind; Host and Origin checks; 4 KiB body cap; sync queue. |
| `src/cli.js` | `main(argv)` | Parses `<source> --out <file> [--verify-only]`; exit 1 on `SyncError`. |
| `web/app.js` | `render(endpoints)`, `updateNotFoundBadge(endpoints)` | Builds the table with `textContent`; `updateNotFoundBadge` sums the `notFound` array lengths and sets the badge text; on a failed request it shows `Not Found count unavailable`. |

## Data shapes

Endpoint (source): `{ method, path, summary, auth, owner }`, values may be missing or null.

Endpoint (documented): the same five keys, each a safe string (possibly `Not Found`).

Sync report: `{ status: 'ok' | 'error', endpoints: number, notFound: number, message: string, time: ISO string }`.

## Not Found badge (FR-13)

- Element: `<span data-testid="not-found-badge">` in the header of `web/index.html`.
- Source of truth: the array returned by `GET /api/endpoints`.
- Count: sum of the lengths of the `notFound` arrays in the `/api/endpoints` result (design review D1); for the default source this is 1 (the `owner` of `POST /invoices`).
- Text: `1 field Not Found` (singular) or `N fields Not Found` (plural); `0 fields Not Found` when there are none.
- Updated after each page load and after each successful sync.
- Written with `textContent` only (NFR-5).

## Sequence: Sync now

1. `app.js` posts `POST /api/sync` with a JSON body and the default paths.
2. `server.js` checks Host, Origin and Content-Type, then enqueues the sync.
3. `sync.js` runs `loadSource`, `describeEndpoints`, `renderDocument`, `syncDocument`.
4. `quality.js` checks the output.
5. `history.js` records the run.
6. Server returns the report; `app.js` shows success or the error, refreshes the table, preview, history and badge.

## Error mapping

| Condition | Result |
| --- | --- |
| Missing, malformed, empty, oversized or wrong-shape source | `SyncError` → HTTP 400 / CLI exit 1; old `docs/API.md` kept |
| Destination outside `docs/` or equal to the source | `SyncError` → HTTP 400 / CLI exit 1 |
| SQLite unavailable | Memory history; sync still succeeds |
| Any other error | HTTP 500 with a generic message; details go to the server log only |

## Tests planned for step 5

- Unit: `redact.js` (each secret pattern and allow-list phrase), `paths.js` (URL, symlink, traversal), `sync.js` (order, empty list, bad sources, atomic write).
- Integration: CLI exit codes; server routes and security headers.
- Playwright: badge text `1 field Not Found`, Sync now success and error, history row.
