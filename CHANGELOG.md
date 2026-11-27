# Changelog

## 1.0.0

### Added
- `docsync` CLI that generates `docs/API.md` from `sources/billing-api.json` (`--out`, `--root`, `--verify-only`).
- `Not Found` for missing, empty, non-string or credential-like values; `No endpoints are defined.` for an empty list.
- Redaction of bearer, basic, JWT, API-key and cloud tokens while keeping `Bearer token required`.
- Document quality check (heading, every endpoint and field, secrets, placeholders).
- Local web console and REST API (`/api/health`, `/api/endpoints`, `/api/api-md`, `/api/history`, `POST /api/sync`).
- Sync history in SQLite with an in-memory fallback, limited to the latest 500 runs.
- Build (`npm run build`) producing `dist/*.tgz` with a sha256 manifest, and local deployment (`npm run deploy:local`).
- Gherkin scenarios, 40 unit/integration tests and 6 Playwright tests.
- GitHub Copilot harness: 11 agents, 5 skills, instructions, a run prompt, hooks and MCP configuration (Atlassian, GitHub).

### Security
- Real-path confinement, atomic writes, loopback binding, Host/Origin/Content-Type checks, CSP, `textContent` rendering.
- The server refuses to overwrite any file that is not a generated Billing API document.
- Hooks block credentials in tool calls, force pushes and edits to hook files.
