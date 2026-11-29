# High-level design (Cursor run)

Input: `docs/architecture.md`. Agent: `architect`.

## Scope

One Node.js process serves a local console and a REST API on `127.0.0.1`. The same sync core is used by the CLI. The source is a local JSON file; the output is `docs/API.md`.

## Context

| Actor or system | Interaction |
| --- | --- |
| Maintainer (browser) | Views endpoints, sees the Not Found badge, clicks Sync now, reads history |
| Maintainer (terminal) | Runs `node src/cli.js` to regenerate `docs/API.md` |
| `sources/billing-api.json` | Read only |
| `docs/API.md` | Written atomically; the only output |
| `data/history.sqlite` | Sync history; optional |

## Main flows

1. **Sync from the console:** the browser sends `POST /api/sync`; the server runs the sync queue, writes `docs/API.md`, runs the quality check, records the run, and returns the report.
2. **Badge:** on page load the browser reads `GET /api/endpoints`, counts the `Not Found` cells (one per field), and shows `N field(s) Not Found` in the header.
3. **Sync from the CLI:** same sync core, exit code 1 on error.

## Quality attributes

| Attribute | Approach |
| --- | --- |
| Safety | Loopback only, Host and Origin checks, no secret in output, no HTML rendering of source |
| Correctness | Validation before write, atomic rename, quality check after write |
| Traceability | Gherkin scenarios and tests per requirement (NFR-7) |
| Portability | Node.js standard library; Windows path handling tested |
| Simplicity | No framework, no build step for the console |

## Risks

| Risk | Mitigation |
| --- | --- |
| `node:sqlite` unavailable on older Node | Dynamic import, memory fallback, documented limit |
| Badge count disagrees with the table | Count is computed from the same `/api/endpoints` data the table uses; tested in Playwright |
| Concurrent syncs overwrite each other | Promise queue serialises syncs |
