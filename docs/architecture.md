# Architecture: SUP-46

Step 2 of the agentic SDLC. Agent: `architect`. Status: awaiting approval (the gate is recorded by the person in `docs/sdlc-status.md`).

Input: `docs/requirements.md` (FR-1 to FR-21, NFR-1 to NFR-9, decisions D-1 to D-11) and `docs/analysis.md`.

SUP-46 is a proof run (D-2). No product feature is added, so this document describes the system as it is in the code, checked file by file in this session, and how the Claude Code and CodeMie layer sits around it. Weak points are listed as candidate findings for step 3 (section 11). They are not resolved here.

Note on wording: this document describes the hook scripts directory, the Copilot hooks directory and the Claude Code project settings file in words. The PreToolUse guard scans the raw text of edit-type tool calls, so the literal paths are not written here.

## 1. Scope and system context

Two things share one repository.

1. The product: a generator that turns `sources/billing-api.json` into `docs/API.md`, a CLI, a loopback REST API and a browser console with a sync history.
2. The delivery layer: an 8-step SDLC run by subagents, skills and slash commands in `.claude/`, guarded by three hooks, with Jira and GitHub reached through MCP.

| Actor or system | Interaction |
| --- | --- |
| Maintainer (terminal) | Runs `npm run sync` or `node src/cli.js`; runs the test, build and deploy commands. |
| Maintainer (browser) | Uses the console on `http://127.0.0.1:<port>`. |
| Maintainer (Claude Code session) | Runs `/run-sdlc SUP-46` and `/approve-step N`; records every gate. |
| Source file | `sources/billing-api.json`, read only, untrusted data. |
| Output file | `docs/API.md`, the only generated document. |
| History store | `data/history.sqlite` (or memory), gitignored. |
| Atlassian MCP | Jira and Confluence over OAuth, `https://mcp.atlassian.com/v2/mcp`. |
| GitHub MCP | Pull request tools over HTTP; the token comes from the `GITHUB_PAT` environment variable, never from a file. |
| CodeMie CLI and model | `codemie-claude` starts Claude Code with the CodeMie profile; the model name is recorded only if observed (FR-21). |

## 2. Component diagram

```mermaid
flowchart LR
  subgraph Person["Maintainer"]
    TERM["Terminal"]
    BROWSER["Browser"]
    CC["Claude Code session<br/>codemie-claude"]
  end

  subgraph Product["Node.js 22.5+ product runtime"]
    CLI["src/cli.js"]
    SERVER["src/server.js<br/>REST API, static files, sync queue"]
    SYNC["src/sync.js<br/>load, describe, render, atomic write"]
    REDACT["src/redact.js<br/>displayValue, containsSecret"]
    PATHS["src/paths.js<br/>resolveWithinRoot"]
    QUALITY["src/quality.js<br/>checkDocumentQuality"]
    HISTORY["src/history.js<br/>SQLite or memory"]
    ERRORS["src/errors.js<br/>SyncError"]
    WEB["web/<br/>index.html, app.js, styles.css"]
  end

  subgraph Data["Files"]
    SRC[("sources/billing-api.json")]
    OUT[("docs/API.md")]
    DB[("data/history.sqlite")]
  end

  subgraph Delivery["Claude Code and CodeMie delivery layer"]
    AGENTS[".claude/agents (11)<br/>generated from .github/agents"]
    SKILLS[".claude/skills (5)<br/>generated from .github/skills"]
    CMDS[".claude/commands<br/>run-sdlc, approve-step"]
    PRE["PreToolUse guard<br/>claude-hook.mjs + guards.mjs"]
    POST["PostToolUse audit<br/>claude-hook.mjs + guards.mjs"]
    START["SessionStart status<br/>claude-hook.mjs + guards.mjs"]
    AUDIT[(".sdlc/audit.log")]
    STATUS[("docs/sdlc-status.md")]
    BUILD["scripts/build.mjs<br/>deploy-local.mjs, stop-local.mjs"]
  end

  subgraph External["External services"]
    JIRA["Atlassian MCP"]
    GH["GitHub MCP"]
  end

  TERM --> CLI
  BROWSER -->|"HTTP on 127.0.0.1"| SERVER
  SERVER --> WEB
  CLI --> SYNC
  SERVER --> SYNC
  CLI --> QUALITY
  SERVER --> QUALITY
  SERVER --> HISTORY
  SYNC --> REDACT
  SYNC --> PATHS
  QUALITY --> SYNC
  QUALITY --> REDACT
  SYNC -.-> ERRORS
  SYNC -->|read| SRC
  SYNC -->|"temp file, rename"| OUT
  QUALITY -->|read| OUT
  HISTORY --> DB
  TERM --> BUILD
  BUILD -->|"npm pack, tar, spawn"| SERVER

  CC --> CMDS
  CMDS --> AGENTS
  AGENTS --> SKILLS
  CC -->|"every tool call"| PRE
  CC -->|"after every tool call"| POST
  CC -->|"session start"| START
  POST --> AUDIT
  START -->|read| STATUS
  CC -->|"gate recorded by the person"| STATUS
  CC --> JIRA
  CC --> GH
```

The delivery layer never calls the product code at run time. It reaches the product only through the same npm commands a person would run (`npm test`, `npm run sync`, `npm run build`, `npm run deploy:local`).

## 3. Component table

### 3.1 Product runtime

| Component | File | Responsibility, as implemented | Requirements |
| --- | --- | --- | --- |
| Error type | `src/errors.js` | `SyncError`, the one class used for expected failures. The CLI and the server treat any other error as unexpected. | FR-6, FR-8, NFR-2 |
| Redaction | `src/redact.js` | `displayValue` is the single place a source value becomes document text. A non-string, null, empty or whitespace-only value, or a value matching a secret pattern, becomes `Not Found`. Otherwise the value is trimmed and line breaks become spaces. Descriptive auth text such as `Bearer token required` is allowed by `DESCRIPTIVE_AUTH`. | FR-3, FR-4, NFR-4, NFR-5, D-11 |
| Path confinement | `src/paths.js` | `resolveWithinRoot` rejects URL schemes, resolves the deepest existing ancestor with `realpath` (so symlinks are followed), and throws `SyncError` if the result is outside the root. | FR-7, NFR-2 |
| Sync core | `src/sync.js` | `loadEndpoints` (size limit 1 MiB, JSON parse, shape checks), `describeEndpoints` (source order, five fields, `notFound` list), `render` (heading `## <method> <path>`, five field lines, or `No endpoints are defined.`), `syncDocs` (rejects destination equal to source or a directory, writes a temp file then renames). | FR-1, FR-2, FR-3, FR-5, FR-6, NFR-2, NFR-6, D-9, D-10 |
| Quality check | `src/quality.js` | Re-reads the source and the output; checks the `# Billing API` start, no secret line, no placeholder markers, each heading, each field line, and the empty-list line. Returns `{ passed, endpointsChecked, notFoundCount }`. | FR-8, NFR-4 |
| History | `src/history.js` | `openHistory` returns `record`, `list`, `close` and `mode`. SQLite through a dynamic `node:sqlite` import with `db/schema.sql`, falling back to an in-memory list. Keeps the newest 500 runs. | FR-11, NFR-8 |
| CLI | `src/cli.js` | `parseArgs` with `--out` (default `docs/API.md`), `--root`, `--verify-only`; one positional source (default `sources/billing-api.json`). Exit 0, 1 for `SyncError`, 2 otherwise. | FR-1, FR-8 |
| Server | `src/server.js` | `createApp` returns `{ server, history, listen, close }`. Routes, Host and Origin checks, JSON-only POST, 4096-byte body cap, security headers, static file serving from `web/`, a promise queue that serialises syncs. Binds `127.0.0.1`. | FR-7, FR-9, FR-11, NFR-3, NFR-4 |
| Console | `web/index.html`, `web/app.js`, `web/styles.css` | Endpoints table with `Not Found` cells (class `nf`), Sync now button, status line, Markdown preview in a `pre` element, history table, header badge `data-testid="not-found-badge"`. DOM is built with `textContent` and `createElement`. | FR-10, FR-12, NFR-5 |
| Schema | `db/schema.sql` | Table `sync_runs` (id, started_at, status `ok` or `error`, endpoints, not_found, error) and an index. | FR-11, NFR-8 |

### 3.2 Build, deploy and tooling

| Component | File | Responsibility | Requirements |
| --- | --- | --- | --- |
| Build | `scripts/build.mjs` | `node --check` on every file in `src/` and `web/`, runs the unit tests, runs `npm pack` into `dist/`, writes `dist/MANIFEST.json` with the sha256, size and file list. | FR-19 |
| Deploy | `scripts/deploy-local.mjs` | Extracts the artefact with `tar` into `.deploy/`, starts `src/server.js` there with `DOCSYNC_ROOT` set to that folder, polls `/api/health` for up to 40 attempts, writes `server.pid`. Fails with exit 1 if the health check does not pass. | FR-19, FR-9 |
| Stop | `scripts/stop-local.mjs` | Sends SIGTERM to the pid in `.deploy/server.pid`. | FR-19 |
| Claude file generator | `scripts/sync-claude.mjs` | Generates `.claude/agents/*.md` and `.claude/skills/*/SKILL.md` from `.github/agents` and `.github/skills`; `--check` exits 1 when they are stale. | FR-13 |
| Tests | `test/*.test.js`, `e2e/*.spec.js` | `node:test` for unit and integration; Playwright against `e2e/start-server.mjs` on port 3100 with a temporary root. | NFR-7, FR-19 |

### 3.3 Delivery layer (Claude Code and CodeMie)

| Component | File | Responsibility | Requirements |
| --- | --- | --- | --- |
| Project memory | `CLAUDE.md` importing `.github/copilot-instructions.md` and the two instruction files | Rules every agent follows: gates, secrets, `Not Found`, commands. | FR-13, NFR-9 |
| Subagents | `.claude/agents/*.md` (11) | One per SDLC step plus `sdlc-orchestrator`, `test-automation`, `deployer`. Generated; edit the Copilot source and run `npm run sync:claude`. | FR-13 |
| Skills | `.claude/skills/*/SKILL.md` (5) | `sdlc-pipeline`, `jira-intake`, `security-review`, `pr-template`, `gherkin-playwright`. | FR-13 |
| Slash commands | `.claude/commands/run-sdlc.md`, `approve-step.md` | `/run-sdlc <ticket>` resumes at the first step that is not approved. `/approve-step <n>` records approval when the person types it. | FR-13 |
| Hook entry | `claude-hook.mjs` in the hook scripts directory | Reads the event JSON from stdin; returns a PreToolUse deny, a SessionStart context, or does the PostToolUse audit write. Any exception returns `{}`. | FR-14 to FR-18 |
| Hook rules | `guards.mjs` in the hook scripts directory | `reasonFor` (credential, protected path for edit-type tools, forced push), `statusSummary`, `audit`, `readStdin`. Shared with the Copilot handler. | FR-14 to FR-18 |
| Hook registration | Claude Code project settings file | Registers the three events with matcher `*` (PreToolUse, PostToolUse) and `startup\|resume` (SessionStart), timeout 10 s. | FR-14 to FR-18 |
| Audit log | `.sdlc/audit.log` | One JSON line per PostToolUse call: `{ time, event, tool }`. Gitignored. | FR-17, NFR-4 |
| Gate register | `docs/sdlc-status.md` | Eight rows with status, approver and date. | FR-13 |
| MCP configuration | `.mcp.json`, plus the local file that enables `atlassian` and `github` | Server URLs. The GitHub header is `Bearer ${GITHUB_PAT}`, expanded from the environment. | FR-13, NFR-4 |
| Copilot variants | Copilot hooks directory, `sdlc-hook.mjs` | Same rules for Copilot. They do not run in Claude Code. Not part of the SUP-46 requirements. | none |

## 4. Technology choices

| Choice | Reason | Requirements |
| --- | --- | --- |
| Node.js 22.5 or newer, ES modules, standard library only at runtime | One runtime for the product, the scripts and the hook handlers. `package.json` has no `dependencies` key, so there is nothing to patch or audit at runtime. No Python anywhere. | NFR-1 |
| `node:http` with hand-written routing | Five routes do not justify a framework. The Host check, Origin check, body cap and header set stay visible in one file (`src/server.js`). | FR-9, NFR-3 |
| `node:fs` temp file plus `renameSync` | A failed write cannot leave a half-written `docs/API.md`; a reader sees the old or the new file. | NFR-2, NFR-6 |
| `node:util` `parseArgs` | Declared options, defaults and an error code for unknown options, without a dependency. | FR-8 |
| `node:sqlite`, imported dynamically | A single file, no service. If the import or the database open fails, history falls back to memory and `mode` reports `memory`. | FR-11, NFR-8 |
| `node:test` and `node:assert/strict` | Unit and integration tests need no runner dependency. | NFR-7 |
| Plain HTML, CSS and one ES module for the console | No build step. The Content-Security-Policy `default-src 'self'` works because there are no inline scripts. DOM is built with `textContent`. | FR-10, NFR-5 |
| Playwright (`@playwright/test`, development only) | Browser tests for FR-10 and FR-12. It is listed under `devDependencies` and is not part of the packaged runtime. | NFR-7, FR-19 |
| Markdown output with a fixed layout | A diff-friendly document; the quality check can compare exact lines. | FR-2, NFR-6 |
| Hook handlers written in Node | Same runtime as the product; no Python. One shared rule file serves the Copilot and Claude handlers. | FR-14 to FR-18 |
| Claude Code agents and skills generated from the Copilot sources | One definition of each role; `npm run check:claude` detects drift. | FR-13 |
| MCP over HTTP for Atlassian and GitHub | Jira and pull request access without storing a token in the repository. The GitHub token is read from the `GITHUB_PAT` environment variable. | FR-13, NFR-4 |

Operating-system tools used by the scripts, outside the Node standard library: `npm` (build runs `npm pack`) and `tar` (deploy extracts the artefact). Both are noted in section 11 (C-12) as environmental dependencies.

Platform note, from the Node documentation and not verified in this session: before Node 22.13 `node:sqlite` needed an experimental flag. `npm start` does not pass one, so on Node 22.5 to 22.12 history would run in memory. The console and `GET /api/history` show the mode, so this is visible.

## 5. Data flow

### 5.1 CLI sync (FR-1 to FR-8)

1. `src/cli.js` parses `<source> --out <file> --root <dir> --verify-only`. Defaults: source `sources/billing-api.json`, output `docs/API.md`, root `.`.
2. Unless `--verify-only` is set, `syncDocs` runs:
   1. `repositoryRoot` resolves the root with `realpath`.
   2. `loadEndpoints` calls `resolveWithinRoot` (URL schemes and escapes become `SyncError`), checks that the source is a file of at most 1 MiB, reads it, rejects empty text, parses JSON, requires an object with an `endpoints` array of objects.
   3. The output path goes through `resolveWithinRoot`. It may not equal the source or be a directory.
   4. `render` calls `describeEndpoints`, which calls `displayValue` on each of the five fields, in source order. An empty list renders `No endpoints are defined.`
   5. The text is written to `<output>.<pid>.<time>.tmp` and renamed over the output. The temp file is removed in `finally`.
3. `checkDocumentQuality` re-reads the source and the output and verifies the start line, secret-free lines, absence of placeholder markers, each heading and each field line.
4. The report `{ passed, endpointsChecked, notFoundCount }` is printed as JSON on stdout and the process exits 0.
5. A `SyncError` prints `error: <message>` on stderr and exits 1. Any other failure prints `unexpected failure` and exits 2. An unknown option prints the parser message and exits 2.

All validation happens before step 2.5, so a bad source leaves the existing output untouched. The quality check runs after the write; see candidate finding C-5.

### 5.2 Console load (FR-9, FR-10, FR-12)

1. The browser requests `/`. `src/server.js` checks the Host header, then serves `web/index.html` with the security headers.
2. `app.js` runs `refresh()`, which issues three requests in parallel: `GET /api/endpoints`, `GET /api/api-md`, `GET /api/history`.
3. `/api/endpoints` returns the endpoints as documented: five redacted strings plus a `notFound` array of field names. The table is built cell by cell with `textContent`; a cell whose field is in `notFound` gets the class `nf`.
4. The badge is the sum of the `notFound` array lengths, written as `N field(s) Not Found`. If the request fails, the badge reads `Not Found count unavailable` with `data-state="error"`, never a number.
5. The preview is the text of `docs/API.md` in a `pre` element. The history table shows the newest 20 runs and the history mode.

### 5.3 Console sync (FR-9, FR-11)

```mermaid
sequenceDiagram
  participant B as Browser (app.js)
  participant S as server.js
  participant Q as sync queue
  participant Y as sync.js
  participant K as quality.js
  participant H as history.js
  B->>S: POST /api/sync, JSON body
  S->>S: Host, Origin, Content-Type checks
  S->>S: read body (max 4096 bytes), parse, must be an object
  S->>Q: enqueue runSync(body)
  Q->>S: output = body.out or docs/API.md; must be .md under docs/
  Q->>S: refuse an existing file that does not start with the Billing API title
  Q->>Y: syncDocs(default source, output)
  Y-->>Q: atomic write done (or SyncError)
  Q->>K: checkDocumentQuality
  K-->>Q: report (or SyncError)
  Q->>H: record ok or error
  S-->>B: 200 report, or 4xx/5xx with { error }
  B->>S: refresh: GET endpoints, api-md, history
```

Points checked in the code:

- The source is always `sources/billing-api.json`. A `source` key in the body is ignored.
- Syncs are serialised by `queue = run.catch(() => {})`; concurrent POSTs run one after another.
- A rejection of `out` (not `.md`, not under `docs/`, not a Billing API document) is thrown before the `try` that calls `history.record`, so those refusals are not in the history. See C-6.
- The client sends `{}`, so the console always syncs the default output.

### 5.4 Build and local deploy (FR-19)

1. `npm run build`: `node --check` on each `.js` file in `src/` and `web/`, then the unit tests, then `npm pack` into `dist/`, then `dist/MANIFEST.json` with the artefact name, sha256, size, file list and time.
2. `npm run deploy:local`: removes `.deploy/`, extracts the artefact with `tar`, starts `src/server.js` from there with `DOCSYNC_ROOT` set to `.deploy/` and `PORT` (default 3000), polls `/api/health` every 250 ms for up to 40 attempts, then writes `server.pid`. It exits 1 and kills the child if the poll never succeeds.
3. The deployed copy has its own `sources/billing-api.json` and its own `docs/API.md` and `data/history.sqlite` under `.deploy/`. It does not write to the repository's `docs/API.md`.
4. `npm run stop:local` sends SIGTERM to the recorded pid.

The health poll checks the port, not the child process. See C-12.

## 6. Hook guards and audit log around the tool calls (FR-14 to FR-18)

The hooks are run by Claude Code, not by CodeMie and not by the product. They wrap every tool call the main session or a subagent makes, including MCP tools.

```mermaid
sequenceDiagram
  participant M as Model or subagent
  participant C as Claude Code
  participant P as PreToolUse hook
  participant T as Tool (Read, Edit, Bash, MCP)
  participant A as PostToolUse hook
  participant L as .sdlc/audit.log
  M->>C: tool call (name + input)
  C->>P: node claude-hook.mjs PreToolUse (event JSON on stdin)
  alt hook error, bad JSON or timeout
    P-->>C: {} (fail open) or no usable answer
    C->>T: run the tool
  else rule matches
    P-->>C: permissionDecision deny + reason
    C-->>M: denied, tool does not run
  else no rule matches
    P-->>C: {}
    C->>T: run the tool
  end
  T-->>C: result
  C->>A: node claude-hook.mjs PostToolUse
  A->>L: append {time, event, tool}
  A-->>C: {}
```

Session start: the `SessionStart` hook (matcher `startup|resume`) calls `statusSummary`, which reads `docs/sdlc-status.md`, keeps the lines that start with a step number 1 to 8, and returns the first six columns as `additionalContext`. If the file is missing it says the SDLC has not started.

What `reasonFor(toolName, input)` checks, in this order, on the text `JSON.stringify(tool_input)`:

| Order | Rule | Applies to | Result |
| --- | --- | --- | --- |
| 1 | Any of eight credential patterns: AWS access key id, GitHub token prefixes (`gh` plus `p`, `o`, `u`, `s` or `r`, then an underscore and 36 or more characters), GitHub fine-grained token, Atlassian token prefix, Stripe secret key, Slack token, JWT with two JSON segments, private key header | every tool | deny |
| 2 | A hook scripts directory path, the Copilot hooks directory path, or a Claude Code settings file path (including the local variant) appears in the text | only tools whose name starts with edit, multiedit, create, write, apply_patch, str_replace, replace, insert or notebookedit (case-insensitive) | deny |
| 3 | `git push` followed, on the same line and with no double quote between, by a long force option or a short force flag preceded by whitespace | every tool | deny |

Facts that follow from the code:

- Rule 2 matches on the text of the whole input, not only on the target path. An edit whose new text merely mentions a protected path is denied. This is why this document names those paths in words.
- Reads, Grep, Glob and Bash are never subject to rule 2 (decision D-6).
- A denied call writes nothing to the audit log: only the PostToolUse branch calls `audit`.
- The audit entry has exactly three keys: `time` (ISO), `event`, `tool`. No input, no output, no decision. This keeps secrets out of the log (FR-17, NFR-4).
- The audit directory is created on demand under the `cwd` sent by Claude Code, falling back to the process working directory.
- Every failure inside the handler, including a write failure to the audit log, ends in the `catch` that prints `{}`. Nothing is raised to the session (FR-18).
- Observed in this session: `.sdlc/audit.log` has lines for calls made by this subagent (Read, Glob, Grep, Write, Edit), so PostToolUse does fire inside subagents. The number of lines is not asserted here because the log is still growing.

The Copilot handler (`sdlc-hook.mjs`) shares `guards.mjs` but reads different field names and is registered through the Copilot hooks directory. It is not exercised by the Claude Code run.

## 7. Trust boundaries

| ID | Boundary | Untrusted side | Controls in the code | Residual concerns |
| --- | --- | --- | --- | --- |
| TB-1 | Source file to document | Contents of `sources/billing-api.json` | Size limit 1 MiB, JSON parse, shape checks, `displayValue` on every field, quality check on the result, `textContent` in the console | C-2, C-5 |
| TB-2 | Caller to server | Any process that can reach the loopback port, including a browser page on another origin | Bind `127.0.0.1`; Host must be `127.0.0.1:<port>` or `localhost:<port>` on every request; for POST, Origin (when present) must match and Content-Type must be JSON; 4096-byte cap; source fixed; output restricted to `.md` under `docs/` and to a file that starts with the Billing API title; CSP and `nosniff` headers | C-7, C-10 |
| TB-3 | Server and CLI to file system | Path strings from the CLI arguments or the request body | `resolveWithinRoot` (URL rejection, `realpath` of the deepest existing ancestor, relative-path check), destination not the source, destination not a directory, temp file plus rename | C-10 |
| TB-4 | Model and subagents to tools | Anything the model decides to run | PreToolUse rules (section 6), per-agent tool lists for agents without MCP tools, human gates in `docs/sdlc-status.md` | C-1, C-3, C-4, C-13, C-14 |
| TB-5 | Claude session to MCP services | Jira ticket text, comments and tool results are data from outside the repository and may contain instructions aimed at the model | OAuth for Atlassian; GitHub token only from the environment; the credential rule in PreToolUse; human gate after each step; no Jira writes until the person says so (D-7) | C-13 |
| TB-6 | Evidence files | The audit log and `docs/verification/` files are written by the same session they attest | Log has no tool input; `.sdlc/` is gitignored | C-3, C-11 |
| TB-7 | Artefact to deployed copy | `dist/*.tgz` extracted into `.deploy/` | Manifest records the sha256 at build time | C-12 |

Assumption: the machine and the user account are trusted. The console has no login and no per-user separation (out of scope: user accounts).

## 8. Error handling

Rule: an expected failure is a `SyncError` with a message that names a file or states a rule and never includes file content. Any other exception is unexpected and is reported generically.

| Failure | Raised in | CLI | HTTP | Effect on `docs/API.md` | History |
| --- | --- | --- | --- | --- | --- |
| Source missing, unreadable or not a file | `loadEndpoints` | exit 1, `Cannot read source file: <name>` | 400 `{ error }` | unchanged | `error` row |
| Source over 1 MiB, empty, invalid JSON, wrong shape, non-object endpoint | `loadEndpoints` | exit 1 | 400 | unchanged | `error` row |
| Path outside the root, or a URL | `resolveWithinRoot` | exit 1 | 400 | unchanged | `error` row when raised inside the sync; not recorded when raised while checking the requested output |
| Destination is the source or a directory | `syncDocs` | exit 1 | 400 | unchanged | `error` row |
| Output not `.md` or not under `docs/`; existing file is not a Billing API document | `outputWithinDocs`, `refuseForeignFile` | not applicable | 400 | unchanged | not recorded (C-6) |
| Quality check fails | `checkDocumentQuality` | exit 1 | 400 | already replaced (C-5) | `error` row |
| Body over 4096 bytes, not JSON, not an object | `readBody`, `handle` | not applicable | 400 | unchanged | not recorded |
| Wrong Content-Type | `assertSameOriginJsonPost` | not applicable | 415 | unchanged | not recorded |
| Host or Origin not allowed | `assertAllowedHost`, `assertSameOriginJsonPost` | not applicable | 403 | unchanged | not recorded |
| `docs/API.md` not yet generated | `GET /api/api-md` | not applicable | 404 | not applicable | not applicable |
| Unknown route | `handle` | not applicable | 404 for `/api/*`, 405 for other methods, 404 for unknown static files | not applicable | not applicable |
| Any other exception | catch in `server.on('request')` | exit 2, `unexpected failure` | 500 `{ error: "Unexpected error" }` | depends on the point of failure | `error` row with `Unexpected error` when inside the sync |
| `node:sqlite` unavailable or database cannot open | `openHistory` | not applicable | none; `mode` is `memory` | not applicable | memory list, newest first |
| Hook handler failure | `claude-hook.mjs` | not applicable | not applicable | not applicable | prints `{}`, the call is allowed (fail open) |
| Deploy health check fails | `deploy-local.mjs` | exit 1, child killed | not applicable | not applicable | not applicable |

Atomicity: the temp file is in the same folder as the output, named with pid and time, removed in `finally`. A failure before the rename leaves the old file. `test/sync.test.js` has a test for the previous document being kept and no `.tmp` left.

Console behaviour: an error from `POST /api/sync` is shown in the status line as `Sync failed: <message>` and the tables are refreshed. A failure of `GET /api/endpoints` shows the error text under the table and the badge text `Not Found count unavailable`. A failure of `GET /api/api-md` shows `docs/API.md has not been generated yet.`

## 9. REST API

Base URL: `http://127.0.0.1:<port>` (default port 3000 for `npm start` and `deploy:local`, 3100 for the e2e server, any free port in tests). Every request first passes the Host check, then the route. Every response carries `Content-Security-Policy: default-src 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and `Cache-Control: no-store`.

| Method and path | Purpose | Request | Success response | Error responses | Requirements |
| --- | --- | --- | --- | --- | --- |
| `GET /api/health` | Liveness, used by the deploy script | none | 200 `{"status":"ok"}` | 403 foreign Host | FR-9, FR-19 |
| `GET /api/endpoints` | Endpoints as they will be documented | none | 200 `{"endpoints":[{method, path, summary, auth, owner, notFound:[field names]}]}` in source order | 400 `{error}` for a bad source; 403 | FR-2, FR-3, FR-4, FR-9, FR-12 |
| `GET /api/api-md` | Current text of `docs/API.md` | none | 200 `text/markdown; charset=utf-8` | 404 `{error}` if not generated; 403 | FR-9, FR-10 |
| `GET /api/history` | Newest 20 runs and the storage mode | none | 200 `{"mode":"sqlite" or "memory","runs":[{id, startedAt, status, endpoints, notFound, error}]}` | 403 | FR-9, FR-11, NFR-8 |
| `POST /api/sync` | Sync, quality check, record history | `Content-Type: application/json`; body empty or a JSON object, at most 4096 bytes; optional `out` (a `.md` file under `docs/`); any other key is ignored | 200 `{"passed":true,"endpointsChecked":n,"notFoundCount":n}` | 400 `{error}` (bad body, bad `out`, foreign file, sync or quality failure); 403 (Host or Origin); 415 (content type); 500 `{error:"Unexpected error"}` | FR-1, FR-7, FR-9, FR-11, NFR-3 |
| `GET /` and other static paths | Console files from `web/` (`.html`, `.js`, `.css`, `.svg` only) | none | 200 with the matching content type | 400 bad percent-encoding; 404 outside `web/` or unknown type; 403 | FR-10, NFR-3, NFR-5 |
| Other method on a non-API path | none | any | none | 405 `{error}` | NFR-3 |
| Any other method or path under `/api/` | none | any | none | 404 `{error}` | FR-9 |

Notes verified in the code:

- The Host header must be exactly `127.0.0.1:<port>` or `localhost:<port>` for every request, including GET.
- `Origin` is checked only on POST, and only when the header is present. See C-7.
- The response to a successful sync is the quality report. It does not include the history row.
- The console never sends `out`; the CLI and API callers can.

## 10. Traceability

### 10.1 Functional requirements

Test names below come from reading the test files in this step. They are not results; step 7 runs them.

| Requirement | Components | Existing tests |
| --- | --- | --- |
| FR-1 | `src/cli.js`, `src/sync.js`, `package.json` script `sync` | `test/sync.test.js` (generates the document), `test/cli.test.js` |
| FR-2 | `src/sync.js` (`describeEndpoints`, `render`) | `test/sync.test.js` |
| FR-3 | `src/redact.js`, `src/sync.js` | `test/redact.test.js` (missing values), `test/sync.test.js` (Not Found) |
| FR-4 | `src/redact.js`, `src/quality.js`, `src/history.js` (sanitised messages only), `web/app.js` | `test/redact.test.js`, `test/sync.test.js` (secrets), `test/server.test.js` (broken source, no leak in error or history), e2e badge scenario with redacted secrets |
| FR-5 | `src/sync.js`, `src/quality.js` | `test/sync.test.js` (empty list) |
| FR-6 | `src/sync.js` (`loadEndpoints`), `src/errors.js`, `src/cli.js` | `test/sync.test.js` (invalid sources, oversized, previous document kept), `test/cli.test.js` (exit 1) |
| FR-7 | `src/paths.js`, `src/sync.js`, `src/server.js` (`outputWithinDocs`, `refuseForeignFile`) | `test/paths.test.js` (the symlink test skips itself when the OS refuses to create a symlink), `test/sync.test.js` (source or directory), `test/server.test.js` (D1, F2) |
| FR-8 | `src/cli.js`, `src/quality.js` | `test/cli.test.js` (exit 0, exit 1, verify-only), `test/sync.test.js` (tampered document). No test for exit 2: C-9 |
| FR-9 | `src/server.js` | `test/server.test.js`, `e2e/documentation-sync.spec.js` |
| FR-10 | `web/index.html`, `web/app.js`, `web/styles.css` | `e2e/documentation-sync.spec.js` |
| FR-11 | `src/history.js`, `db/schema.sql`, `src/server.js` (`runSync`) | `test/history.test.js`, `test/server.test.js`; gap in C-6 |
| FR-12 | `web/app.js`, `web/index.html` | `e2e/documentation-sync.spec.js` (default, zero, redacted, follows sync, unavailable) |
| FR-13 | Delivery layer: `.claude/agents`, `.claude/skills`, `.claude/commands`, `CLAUDE.md`, `docs/sdlc-status.md`, `scripts/sync-claude.mjs` | `test/claude-config.test.js` (agents and skills current, commands take arguments). The approval record is a human act with no automated test: C-14 |
| FR-14 | Hook rules (`guards.mjs` `reasonFor`), hook entry (`claude-hook.mjs`), hook registration | `test/claude-hooks.test.js` |
| FR-15 | same | `test/claude-hooks.test.js` (edit, write, multi-edit denied; read allowed) |
| FR-16 | same | `test/claude-hooks.test.js` (long form denied, normal push allowed). The short form has no test: C-9 |
| FR-17 | `guards.mjs` (`audit`), `claude-hook.mjs`, `.sdlc/audit.log` | `test/claude-hooks.test.js` (audit line) |
| FR-18 | `claude-hook.mjs` (outer `catch`), `guards.mjs` (`statusSummary`) | `test/claude-hooks.test.js` (malformed input, SessionStart) |
| FR-19 | `scripts/build.mjs`, `scripts/deploy-local.mjs`, `scripts/stop-local.mjs`, `deployer` and `verifier` agents | Run in step 7; output goes to the verification report |
| FR-20 | `verifier` agent and the verification report (process requirement, no product component) | Step 7 compares the printed counts with 53 and 11 |
| FR-21 | `verifier` agent and the verification report (process requirement) | Step 7 records the observed model name or "not observed" |

### 10.2 Non-functional requirements

| Requirement | Components | Existing tests or evidence |
| --- | --- | --- |
| NFR-1 | `package.json` (no `dependencies` key; `devDependencies` holds only the Playwright test package), all of `src/` | No test asserts it: C-9 |
| NFR-2 | `src/sync.js` (validate, then temp file and rename), `src/paths.js` | `test/sync.test.js` (previous document kept, no temp files) |
| NFR-3 | `src/server.js` | `test/server.test.js` (D2, F1, body limits, static confinement), e2e (cross-site request, headers) |
| NFR-4 | `src/redact.js`, `src/quality.js`, `src/history.js`, `guards.mjs` (audit has no input), `.mcp.json` (token from the environment), `.gitignore` | `test/server.test.js` (D10), `test/claude-config.test.js` (`.mcp.json`), `test/claude-hooks.test.js` |
| NFR-5 | `web/app.js` (`textContent`), `web/index.html` (no inline script), CSP header | e2e (source content rendered as text) |
| NFR-6 | `src/sync.js` (`render` has no timestamp or random value) | No test compares two runs byte for byte: C-9 |
| NFR-7 | `test/`, `e2e/`, the rules in `.github/instructions/` | Step 7 builds the requirement-to-test table |
| NFR-8 | `src/history.js`, `db/schema.sql` | `test/history.test.js` (memory fallback, 500-run prune in both modes) |
| NFR-9 | `src/quality.js` (placeholder check on `docs/API.md` only), the reviewer and verifier agents | Steps 6 and 7 scan the documents; `src/quality.js` does not |

### 10.3 Decisions

| Decision | Where applied |
| --- | --- |
| D-1 (SUP-1 rules plus source order and 500 runs) | `redact.js`, `sync.js`, `history.js` |
| D-2 (proof run) | This architecture plans no product file change |
| D-3 (keep the keyword rule) | `redact.js` `KEY_WORDS` patterns; consequence in C-2 |
| D-4 (evidence location) | Step 7 output in `docs/verification-report.md` and `docs/verification/codemie-<timestamp>/` |
| D-5 (observed model only) | FR-21, `verifier` |
| D-6 (edit-type tools only) | `guards.mjs` `EDIT_TOOLS` and rule 2; consequence in C-1 |
| D-7 (no Jira writes unless the person says so) | `sdlc-orchestrator`, `/approve-step`; see C-14 |
| D-8 (pull request optional) | Step 8, `pr-author` |
| D-9 (duplicates kept) | `describeEndpoints` maps the array; no de-duplication, no sort |
| D-10 (extra fields ignored) | `describeEndpoints` reads only the five fields |
| D-11 (line breaks become spaces) | `displayValue` |

Every FR and NFR above names at least one component. FR-19 to FR-21 and NFR-7 and NFR-9 are carried by scripts and agents, not by product modules.

## 11. Candidate findings for the step 3 design review

These are observed weak points. None is resolved here. Severity is my first estimate for the reviewer to confirm or change. The IDs are `C-n` because the documentation rules reserve `D-n` for design-review findings and `D-1` to `D-11` are already the requirement decisions; the reviewer assigns the final IDs.

| ID | Severity | Weak point | Evidence | Requirements affected |
| --- | --- | --- | --- | --- |
| C-1 | High | **Bash gap in the protected-file guard.** The protected-path rule applies only to edit-type tool names. A shell command that edits, redirects into, moves or deletes a hook script or a settings file is not checked. D-6 accepts this for the requirement, but the design still has the gap. | `guards.mjs`: the `EDIT_TOOLS` condition in `reasonFor`; no Bash branch | FR-15, NFR-4 |
| C-2 | Medium | **Keyword secret rule false positives.** The second pattern in `redact.js` matches the words `api key`, `access token`, `client secret`, `password`, `secret` and `credential` alone, with no value. A summary such as "Reset a user password" becomes `Not Found`, and a method or path can become `Not Found`, giving a heading such as `## Not Found /invoices`. A `Bearer` value that is not one of the four allowed phrasings (for example "Bearer JWT required") also becomes `Not Found`. | `redact.js` second pattern and `DESCRIPTIVE_AUTH`; analysis gap G3; D-3 | FR-3, FR-4 |
| C-3 | High | **Fail-open hooks.** A parse error, an exception, a missing Node binary or a timeout lets the call through, and the credential guard goes silent. A failed audit write goes to the same `catch`, so a call can run with no audit line and no signal. How Claude Code treats a hook timeout or a non-zero exit is not verified here. | `claude-hook.mjs` outer `catch`; FR-18; CLAUDE.md "fail open" | FR-14 to FR-18 |
| C-4 | Medium | **Guard pattern coverage is narrow.** The protected-path pattern is case-sensitive, and the development host is Windows. Credential patterns scan tool input only, not tool results, so a secret that a Read or Bash call returns is not seen. Token patterns need 36 or more characters (GitHub) or similar minimum lengths, so shorter values pass. The force rule needs `git push` with the option later on the same line and no double quote between, so `git -C <dir> push`, a `+` refspec, combined short flags such as `-fu`, or the option after a quoted argument are not matched. The same rule also denies a harmless mention of the command inside an echo or a commit message. | `guards.mjs` `PROTECTED` (no `i` flag), `SECRET_PATTERNS`, the push expression | FR-14, FR-15, FR-16 |
| C-5 | Medium | **Quality check runs after the write.** If it fails, the new file is already in place, so "existing file byte-identical" holds for source errors but not for a quality failure. | `cli.js` and `server.js` `runSync`: `syncDocs` then `checkDocumentQuality` | FR-6, NFR-2 |
| C-6 | Medium | **Refused sync requests are not in the history.** A bad `out` or a refusal to overwrite a foreign file is thrown before the block that records history. FR-11 says every sync, successful or failed, is recorded. Host, Origin, content-type and body errors are also unrecorded; whether those count as syncs is for the reviewer. | `server.js` `runSync`: `outputWithinDocs` and `refuseForeignFile` come before `try` | FR-11 |
| C-7 | Low | **Malformed Origin gives 500.** `new URL(origin)` throws a `TypeError` for a value that is not a URL, such as `null`, which a sandboxed page can send. The request is still refused, but as 500 `Unexpected error` instead of 403. | `server.js` `assertSameOriginJsonPost` | NFR-3 |
| C-8 | Medium | **The CLI destination is wider than the API's.** `syncDocs` refuses only the source file and directories. `--out` may name any other file inside the repository, including code, and it is replaced without the title check that the API applies. | `sync.js` `syncDocs`; `server.js` `refuseForeignFile` | FR-7 |
| C-9 | Medium | **Test gaps against NFR-7.** Not found in `test/` by reading: CLI exit code 2; the short force flag; a check that `package.json` has no `dependencies`; two runs giving byte-identical files; a scan of the SDLC documents for placeholder text. The symlink test skips itself on Windows without the symlink privilege, so symlink confinement may be unproven on this host. | `test/` files; `paths.test.js` `t.skip` | FR-7, FR-8, FR-16, NFR-1, NFR-6, NFR-9 |
| C-10 | Low | **Case-sensitive `.md` check.** `outputWithinDocs` requires the literal suffix `.md`, and `relative.startsWith('..')` also rejects a name that begins with two dots. Both fail closed. | `server.js` | FR-7 |
| C-11 | Medium | **Audit log is weak evidence.** It is a local file in a gitignored folder, writable by the session it records. It has no agent identity, no hash chain, and no record of denied calls or failed tools. It shows calls that ran, which does not show that a guard denied anything. | `guards.mjs` `audit`; `.gitignore` | FR-17, NFR-4 |
| C-12 | Medium | **Deploy health check can pass against the wrong process.** It polls the port and never checks that its own child is alive. If something already listens on the port, the check passes and the recorded pid belongs to a child that may have exited. The scripts also need `tar` and `npm` outside Node. | `deploy-local.mjs` polling loop and `spawnSync('tar')` | FR-19 |
| C-13 | High | **Prompt injection through MCP content, and unrestricted subagents.** Jira text and comments are untrusted input to the model. The generator omits the tool list for any agent that uses MCP tools, so those agents (requirements-analyst, planner, implementer, pr-author, sdlc-orchestrator in this tree) inherit every tool, including Bash, which the path guard does not cover (C-1). | `sync-claude.mjs` (`usesMcp`), agent frontmatter in `.claude/agents`, `docs/codemie-demo.md` known limits | FR-13, FR-15, NFR-4 |
| C-14 | High | **Gate integrity is policy, not a control.** `docs/sdlc-status.md` is not in the protected set and agents have edit tools. "The agent never approves" is an instruction. SessionStart then feeds the file back as trusted context. `/approve-step` has the agent write the approver name and date after the person's command. | `guards.mjs` `PROTECTED`; `.claude/commands/approve-step.md` | FR-13 |
| C-15 | Medium | **Protected set omits other control files.** `.mcp.json` (server URLs), `.claude/agents`, `.claude/commands`, `.claude/skills`, `CLAUDE.md` and the instruction files can be changed by an edit tool without a denial. Agent and skill drift is caught by `npm run check:claude` and a unit test, but commands, `.mcp.json` and `CLAUDE.md` have no such check. | `guards.mjs` `PROTECTED` | FR-15 |
| C-16 | Low | **Duplicated secret rules.** `redact.js` and `guards.mjs` keep separate pattern lists with different thresholds; a change to one does not change the other. Two patterns in `redact.js` overlap (the second subsumes the first). | both files | FR-4, FR-14 |
| C-17 | Low | **Hook cost on every call.** PreToolUse and PostToolUse each start a Node process for every tool call (matcher `*`, timeout 10 s). Not measured. | the hook registration | FR-14, FR-17 |

## 12. Limits of this document

- This step ran no command. No test result, count or timing is claimed. Test names come from reading the files.
- Claims about Claude Code behaviour (timeout handling, reloading of hook settings mid-session) are marked as unverified where they appear.
- `docs/hld.md`, `docs/lld.md` and `docs/wireframes.md` exist from the Cursor run. They are not rewritten in this response. Section 13 lists where they differ from the code.

## 13. Differences between the earlier design documents and the code

Checked while writing this document. The reviewer or the person decides whether to amend the three files.

| Document | Statement | Code |
| --- | --- | --- |
| `docs/hld.md`, `docs/wireframes.md` | The badge counts `Not Found` cells in the table. | `web/app.js` sums the lengths of the `notFound` arrays from `/api/endpoints`. The result is the same for the default source. |
| `docs/lld.md` | Exports named `loadSource`, `renderDocument`, `syncDocument`, `checkDocument`, `recordRun`, `listRuns`, `createServer` and `main`. | Actual exports: `loadEndpoints`, `describeEndpoints`, `render`, `syncDocs`, `checkDocumentQuality`, `openHistory` (returning `record`, `list`, `close`), `createApp`. `main` is not exported. |
| `docs/lld.md` | Sync report `{ status, endpoints, notFound, message, time }`. | The API returns `{ passed, endpointsChecked, notFoundCount }`. History rows use `startedAt`, `status`, `endpoints`, `notFound`, `error`. |
| `docs/lld.md` | Other errors give HTTP 500 and details go to the server log. | The server writes no log. The 500 body is generic. |
| `docs/wireframes.md` | The sync error shows with `role="alert"` and wording such as "Source file is missing or not valid JSON"; the title reads "Billing API documentation sync". | The sync error is in the status line (`role="status"`, text `Sync failed: <message>`). The page title and heading read "Documentation Sync Console". |
| `docs/hld.md`, `docs/previous-run-sup31/architecture.md` | `GET /api/history` and `GET /api/endpoints` return arrays. | They return `{ mode, runs }` and `{ endpoints }`. |

## 14. Amendments from the design review (step 3)

Source: `docs/design-review.md`. Findings there use `DR-n`. Sections 1 to 13 are unchanged; this section records only what the review decided. Verdict: approve for step 4 with conditions.

| Decision | Change to this document | Finding |
| --- | --- | --- |
| Rendered text is screened before the write | Section 5.1, step 2.5: `syncDocs` scans every rendered line with the quality line rule before the temp file is written. A failure leaves the old file. The check after the write (step 3) stays as a second control. Section 8, "Quality check fails": the document is no longer replaced when the cause is a secret-looking line. | DR-7 (C-5) |
| Unparsable Origin gives 403 | Section 9 note on Origin and section 7 TB-2: an Origin that cannot be parsed is treated as foreign and answered 403, not 500. | DR-11 (C-7) |
| A "sync" for FR-11 is a run that reached `syncDocs` | Section 5.3 and section 8: refused requests (output, Host, Origin, content type, body) are not recorded, by decision and not by oversight. | DR-12 (C-6) |
| Fail-open stays; detection is a step 7 check | Section 6: the verifier compares the audit log before and after step 7. The log shows that tools ran, not that a guard fired. | DR-4, DR-10 |
| Bash and non-edit tools stay outside the path guard for SUP-46 | Section 6 rule 2 and TB-4: accepted under D-6. Steps 6 and 7 check the hook and settings paths with `git diff --stat`. Hook edits are deferred to the person. | DR-1, DR-5, DR-6 |
| MCP-using agents keep all tools for this run | Section 3.3, subagents: accepted. Planner and implementer treat Jira text as data. Explicit tool lists are deferred. | DR-2 (C-13) |
| Gate integrity is a process control | Section 3.3, gate register: the person reads the diff of `docs/sdlc-status.md` at each gate. D-7 is read as allowing the one Jira comment that `/approve-step` posts. | DR-3 (C-14) |
| Deploy procedure in step 7 | Section 5.4: before the deploy, confirm the port is free; after it, read the server log and confirm the recorded pid is alive. | DR-9 (C-12) |
| Recorded exceptions to NFR-7 | Section 10.2: the atomic-write fault case and the sync queue have no test that fails when the control is removed (DR-8, DR-18). Step 6 reads the code; step 7 states the exception. | DR-8, DR-18 |
| Test changes planned in step 5 | Section 10: new tests for the cross-field secret heading, Origin `null`, the body cap, static confinement, the junction fallback, the short force flag, MCP server URLs, no `dependencies` key, byte-identical runs and CLI exit 2. This closes the gaps C-9 names, except those recorded above. | DR-5, DR-6, DR-7, DR-8, DR-11 |

Product code changes planned: `src/sync.js` and `src/quality.js` (DR-7), `src/server.js` (DR-11). Nothing else in `src/`, `web/` or `scripts/` changes in step 5.

Candidate mapping: C-1 to DR-1, C-2 to DR-14, C-3 to DR-4, C-4 to DR-5, C-5 to DR-7, C-6 to DR-12, C-7 to DR-11, C-8 to DR-13, C-9 to DR-8, C-10 to DR-15, C-11 to DR-10, C-12 to DR-9, C-13 to DR-2, C-14 to DR-3, C-15 to DR-6, C-16 to DR-16, C-17 to DR-17. New in review: DR-18 to DR-21.
