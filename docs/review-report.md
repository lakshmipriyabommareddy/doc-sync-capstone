# Code Review Report

Agent: `code-reviewer`. Scope: all of `src/`, `web/`, `scripts/`, `db/`, `test/`, `e2e/`, `.github/`. Method: reading plus probes against the running server and CLI (`curl`, crafted sources, `npm audit`).

## Findings

| ID | Area | Severity | Finding | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| F1 | Security | Medium | The Host check ran only on `POST`. A DNS-rebinding page could read `GET /api/endpoints` and `/api/api-md`. | `curl -H 'Host: evil.example:3300' /api/endpoints` returned `200` | Fixed: Host check on every request; test `review F1` |
| F2 | Correctness / Security | High | `POST /api/sync {"out":"docs/requirements.md"}` overwrote a hand-written document. | `docs/requirements.md` was replaced by `# Billing API ...` | Fixed: refuse any existing file that does not start with `# Billing API`; test `review F2` |
| F3 | Error handling | Low | `sync_runs` grew without limit. | Code reading | Fixed: keep the latest 500 runs (SQLite and memory); two tests |
| F4 | Correctness | Low | `Summary: Use Bearer token (JWT) required` is shown as `Not Found` because it contains `Bearer` followed by a word. | Probe with a crafted source | Accepted: errs on the safe side; documented as a known limitation |
| F5 | Correctness | Info | Duplicate endpoints (same method and path) render twice. | Probe | Accepted: the source is authoritative; out of scope |
| F6 | Security | Info | A Markdown link such as `[x](javascript:alert(1))` is copied into `docs/API.md`. | Probe | Accepted: the console shows the text in a `<pre>` via `textContent`; downstream Markdown renderers must sanitise links |

## Seven-area summary

| Area | Result |
| --- | --- |
| Correctness | Output deterministic, five fields per endpoint, `Not Found` rule and empty-list line verified. F2 fixed. |
| Security | Loopback bind, Host/Origin/Content-Type checks, 4 KiB body cap, CSP, `nosniff`, `textContent` UI, symlink-safe paths, secrets redacted. F1 and F2 fixed. No secret appears in API errors or history (tested). |
| Error handling | `SyncError` for expected failures with `400/403/415`; unexpected errors return a generic `500`. The failed sync keeps the previous file and removes the temp file (tested). |
| Test coverage | 40 unit/integration tests plus 6 browser tests; every design-review decision D1-D10 and every review finding F1-F3 has a test. Gap: no test of the `500` branch. |
| Code clarity | Small modules, one responsibility each, no comments that restate code. `server.js` is the longest file (199 lines) and could be split if routes grow. |
| DRY | One redaction function, one path resolver and one renderer are shared by the CLI and server. The hook script holds its own narrower secret patterns on purpose (fewer false positives on file edits). |
| Dependency safety | No runtime dependencies. One dev dependency (`@playwright/test`). `npm audit`: 0 vulnerabilities. `node:sqlite` is experimental in Node 22; guarded by the memory fallback. |

## Verdict

Approve after F1-F3 (done). F4-F6 are accepted limitations and are listed in the pull request.
