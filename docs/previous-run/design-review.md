# Design Review

Agent: `design-reviewer` (read-only). Input: `docs/architecture.md`, `docs/requirements.md`. Reviewed before the server, UI and history code were written. The Node port of the sync core already existed as a baseline and was reviewed with the new components.

## Risks / Findings

| ID | Severity | Risk | Where |
| --- | --- | --- | --- |
| D1 | High | `POST /api/sync` accepting `source`/`out` from the request would let any web page overwrite repository files. | `server.js` |
| D2 | High | A web page the maintainer visits could send a cross-site `POST` to `http://127.0.0.1:3000` (CSRF, DNS rebinding). | `server.js` |
| D3 | High | Source values are untrusted. Putting them in `innerHTML` would give stored XSS in the console. | `web/app.js` |
| D4 | High | Credential leak when a token follows a descriptive word (`Bearer token <value>`); Basic credentials and JWTs are not covered by naive patterns. | `redact.js` |
| D5 | Medium | A symlink inside the repository can point outside it and defeat a prefix check on the path string. | `paths.js` |
| D6 | Medium | Two overlapping syncs could interleave temp files and history rows. | `server.js` |
| D7 | Medium | Static file serving could be tricked into reading outside `web/` with `..` or encoded separators. | `server.js` |
| D8 | Medium | `node:sqlite` is experimental and absent before Node 22.5; the console must not die without it. | `history.js` |
| D9 | Low | A very large source file can exhaust memory. | `sync.js` |
| D10 | Low | History rows and API errors must not echo source content, only sanitised messages. | `history.js`, `server.js` |

## Agreed Decisions

| Risk | Decision |
| --- | --- |
| D1 | The API ignores `source` and uses the defaults. An optional `out` is accepted only when it resolves to a `.md` file under `docs/`. The destination can never be the source file. |
| D2 | Bind to `127.0.0.1`. Reject a `POST` unless `Content-Type` is `application/json`, `Host` is `127.0.0.1:<port>` or `localhost:<port>`, and any `Origin` header matches. |
| D3 | The UI writes with `textContent` only. The server sends a `Content-Security-Policy` of `default-src 'self'` and `X-Content-Type-Options: nosniff`. |
| D4 | Redact any `Bearer <word>` unless the whole value is a descriptive phrase (`Bearer token required`, `needed`, `optional`, `none`). Add Basic and JWT patterns. |
| D5 | Resolve the real path of the deepest existing ancestor before comparing with the root. |
| D6 | Serialise syncs through a promise queue. |
| D7 | Resolve the requested file against `web/` and reject anything outside; serve only an allow-list of extensions. |
| D8 | Load SQLite dynamically; on failure use an in-memory history and report the mode in `GET /api/history`. |
| D9 | Reject sources larger than 1 MiB. |
| D10 | Errors and history store only `SyncError` messages, which name files but never content. |

## Verdict

Approve the architecture with D1-D10 added. Each decision needs a test that fails when the control is removed.
