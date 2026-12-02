# Low-level design (Cursor run)

Input: `docs/architecture.md`, `docs/hld.md`. Agent: `architect`. No code is written in this step.

## Module interfaces

| Module | Export | Behaviour |
| --- | --- | --- |
| `src/redact.js` | `displayValue(value)` | Returns the value as safe text, or `Not Found` for missing, null, empty, whitespace-only, non-string or secret values. Keeps allow-listed phrases such as `Bearer token required`. |
| `src/paths.js` | `resolveWithinRoot(relPath, root)` | Rejects URLs; resolves the deepest existing ancestor with `realpath`; throws `SyncError` if outside the root. |
| `src/sync.js` | `loadEndpoints(sourcePath, { root })`, `describeEndpoints(endpoints)`, `render(endpoints)`, `syncDocs(sourcePath, outputPath, { root })` | `loadEndpoints` validates the source (size cap, JSON, object with an `endpoints` array of objects) and returns `{ source, endpoints }`. `describeEndpoints` returns the five fields as safe strings plus a `notFound` array of field names. `render` builds the Markdown (empty list gives `No endpoints are defined.`). `syncDocs` refuses a destination equal to the source or a directory, screens every rendered line for secrets, then writes atomically (temp file in the same folder, then rename) and returns the output path. Also exports `REQUIRED_FIELDS`, `MAX_SOURCE_BYTES` and `EMPTY_STATUS_LINE`. |
| `src/quality.js` | `checkDocumentQuality(sourcePath, outputPath, { root })`, `lineContainsSecret(line)` | Re-reads the output; checks the `# Billing API` start, secrets, placeholder markers, endpoint headings and field lines. Returns `{ passed, endpointsChecked, notFoundCount }` or throws `SyncError`. |
| `src/history.js` | `openHistory({ dbPath })` | Returns `{ mode, record(run), list(limit), close() }`. `mode` is `sqlite` or `memory`. SQLite table `sync_runs` (schema in `db/schema.sql`); keeps the newest 500 rows; memory array when no path is given or `node:sqlite` cannot open. `record` takes `{ status, endpoints, notFound, error }`. |
| `src/server.js` | `createApp({ root, webDir, dbPath })` | Returns `{ server, history, listen(port, host), close() }`. Routes listed in `docs/architecture.md`; loopback bind; Host and Origin checks; 4 KiB body cap; sync queue. Started directly, it reads `DOCSYNC_ROOT` and `PORT`. |
| `src/cli.js` | none (the file runs `main(argv)` on load; `main` is not exported) | Parses `[source] --out <file> --root <dir> --verify-only`; prints the quality report as JSON; exit 1 on `SyncError`, exit 2 on any other failure. |
| `web/app.js` | none (a browser module with no exports); functions `loadEndpoints`, `loadPreview`, `loadHistory`, `refresh`, `setStatus`, `updateNotFoundBadge(endpoints)` | Builds the tables with `textContent`; `updateNotFoundBadge` sums the `notFound` array lengths and sets the badge text; on a failed request it shows `Not Found count unavailable`. |

## Data shapes

Endpoint (source): `{ method, path, summary, auth, owner }`, values may be missing or null.

Endpoint (documented): the same five keys, each a safe string (possibly `Not Found`).

Described endpoint (`describeEndpoints`): the five fields as safe strings plus `notFound`, an array of the field names that read `Not Found`. `GET /api/endpoints` returns `{ endpoints: [...] }`.

Sync report (returned by `POST /api/sync` and printed by the CLI): `{ passed: true, endpointsChecked: number, notFoundCount: number }`. A failed sync returns `{ error: string }` with the status below.

History run (`history.list`): `{ id, startedAt (ISO string), status: 'ok' | 'error', endpoints: number, notFound: number, error: string | null }`. `GET /api/history` returns `{ mode, runs }`.

## Not Found badge (FR-13)

- Element: `<span data-testid="not-found-badge">` in the header of `web/index.html`.
- Source of truth: the `endpoints` array in the `{ endpoints }` object returned by `GET /api/endpoints`.
- Count: sum of the lengths of the `notFound` arrays in the `/api/endpoints` result (design review D1); for the default source this is 1 (the `owner` of `POST /invoices`).
- Text: `1 field Not Found` (singular) or `N fields Not Found` (plural); `0 fields Not Found` when there are none.
- Updated after each page load and after each successful sync.
- Written with `textContent` only (NFR-5).

## Sequence: Sync now

1. `app.js` posts `POST /api/sync` with a JSON body and the default paths.
2. `server.js` checks Host, Origin and Content-Type, then enqueues the sync.
3. `server.js` checks that the output is a `.md` file under `docs/` and not a foreign file, then calls `syncDocs`, which runs `loadEndpoints`, `render` (using `describeEndpoints`) and the atomic write.
4. `checkDocumentQuality` checks the output.
5. `history.record` stores the run (status `ok`, or `error` with the message).
6. Server returns the report; `app.js` shows success or the error in the status line, then refreshes the table, preview, history and badge.

## Error mapping

| Condition | Result |
| --- | --- |
| Missing, malformed, empty, oversized or wrong-shape source | `SyncError` → HTTP 400 / CLI exit 1; old `docs/API.md` kept |
| Destination outside `docs/`, not `.md`, equal to the source, a directory, or a file that is not a generated document | `SyncError` → HTTP 400 (server); the CLI applies only the source, directory and root checks and exits 1 |
| Host not allowed, or Origin not in the allow-list or unparsable | HTTP 403 |
| `Content-Type` is not `application/json` | HTTP 415 |
| Body over 4 KiB, or not a JSON object | `SyncError` → HTTP 400 |
| Unknown CLI option or any other non-`SyncError` CLI failure | CLI exit 2 |
| SQLite unavailable | Memory history; sync still succeeds |
| Any other server error | HTTP 500 with the body `{ "error": "Unexpected error" }`; the server writes no log |

## Tests planned for step 5

- Unit: `redact.js` (each secret pattern and allow-list phrase), `paths.js` (URL, symlink, traversal), `sync.js` (order, empty list, bad sources, atomic write).
- Integration: CLI exit codes; server routes and security headers.
- Playwright: badge text `1 field Not Found`, Sync now success and error, history row.
