# Implementation plan: SUP-46

Step 4 of the agentic SDLC. Agent: `planner`. Status: awaiting approval (the gate is recorded by the person in `docs/sdlc-status.md`).

Inputs (approved): `docs/requirements.md`, `docs/architecture.md` (section 14), `docs/design-review.md` (DR-1 to DR-21).

**Scope (D-2).** Proof run, no new feature. Two product code changes (DR-7, DR-11), test-only changes for DR-5, DR-6, DR-8, a README check, and an evidence run. Nothing else in `src/`, `web/` or `scripts/` changes. No browser test changes: no UI behaviour changes, so `e2e/` and `features/` stay as they are and `npm run test:e2e` runs as evidence only.

**Wording.** The PreToolUse guard scans raw tool-call text. This plan describes secret-like inputs, the force flag and protected files in words.

**Rules for step 5.** Each test is written first and shown failing (or, for test-only tasks, shown failing with the control removed, see "Control-removal check"). Test counts come from commands run in the session, never from this file.

## Jira links

Jira reading: `parent = SUP-46` returned no sub-tasks (searched through the Atlassian tools in this step). Requirement D-7 says no Jira writes and DR-3 allows only the one comment posted by `/approve-step`. The request to create sub-tasks conflicts with D-7, so none were created. The Jira column below reads `SUP-46` (parent) until the person decides. See "Decision for the person".

## Tasks

| ID | Title | Files | Jira | Blocked by | Covers |
| --- | --- | --- | --- | --- | --- |
| T-1 | Baseline test run | none (output only) | SUP-46 | none | NFR-9, FR-20 |
| T-2 | Failing tests for the cross-field secret heading and byte-identical runs | `test/sync.test.js` | SUP-46 | T-1 | DR-7, FR-4, FR-6, NFR-2, NFR-6 |
| T-3 | Pre-write secret scan (shared line check) | `src/quality.js`, `src/sync.js` | SUP-46 | T-2 | DR-7, FR-4, FR-6, NFR-2, NFR-4 |
| T-4 | Failing test for a malformed Origin | `test/server.test.js` | SUP-46 | T-3 | DR-11, NFR-3 |
| T-5 | Malformed Origin returns 403 | `src/server.js` | SUP-46 | T-4 | DR-11, NFR-3 |
| T-6 | Server control tests: body cap, static confinement | `test/server.test.js` | SUP-46 | T-5 | DR-8, NFR-3, NFR-7, FR-7 |
| T-7 | Symlink confinement test with junction fallback | `test/paths.test.js` | SUP-46 | T-1 | DR-8, FR-7, NFR-7 |
| T-8 | Short force flag test | `test/claude-hooks.test.js` | SUP-46 | T-1 | DR-5, FR-16 |
| T-9 | MCP server URL pin and no `dependencies` key | `test/claude-config.test.js` | SUP-46 | T-1 | DR-6, NFR-1 |
| T-10 | CLI unknown option exits 2 | `test/cli.test.js` | SUP-46 | T-1 | DR-8, FR-8 |
| T-11 | README check and update | `README.md` | SUP-46 | T-3, T-5, T-6, T-7, T-8, T-9, T-10 | NFR-9, FR-20 |
| T-12 | Evidence run | `docs/verification/codemie-<timestamp>/` (output files) | SUP-46 | T-11 | FR-19, FR-20, FR-21, DR-4, DR-9, DR-10 |

Order of work: T-1, T-2, T-3, T-4, T-5, T-6, then T-7 to T-10 in any order, then T-11, T-12. Every code task is preceded by its failing test task.

## Task details

### T-1 Baseline test run
- Goal: know the starting state before any change.
- Test first: none; this task writes nothing.
- Done-check: `npm test`. Record the exit code and the pass, fail and skip counts printed. The symlink test may show as skipped on this host (DR-8).

### T-2 Failing tests for the cross-field secret heading and byte-identical runs
- Goal: pin DR-7 and NFR-6 before touching `src/`.
- Failing test: in `test/sync.test.js`, a source with one endpoint whose method is the word Bearer and whose path is a short alphanumeric value. Each field passes redaction alone, but the joined heading `## <method> <path>` matches the bearer-with-value rule. Assert that `syncDocs` throws `SyncError`, the previous `docs/API.md` (a fixture file in the temp root) is byte-identical, and no `.tmp` file remains. Second test: two runs on the same source give byte-identical files (NFR-6; passes now, kept as a regression).
- Expected now: the DR-7 test fails because the file is already replaced when the check runs.
- Done-check: `node --test test/sync.test.js` shows the DR-7 test failing and the NFR-6 test passing.

### T-3 Pre-write secret scan
- Goal: `syncDocs` scans every rendered line before the temp file is written; the check after the write stays as a second control.
- Files: `src/quality.js` exports one shared line check (the rule `checkDocumentQuality` already uses); `src/sync.js` calls it after `render` and before the temp write, and throws `SyncError` that names the file but not the content.
- Rules: no new dependency; paths through `resolveWithinRoot`; atomic write unchanged.
- Done-check: `node --test test/sync.test.js test/redact.test.js`, then `npm test`. All pass. The T-2 DR-7 test passes, and fails again if the pre-write call is removed (control-removal check).

### T-4 Failing test for a malformed Origin
- Goal: pin DR-11.
- Failing test: in `test/server.test.js`, a POST to `/api/sync` with a valid Host, JSON content type and an Origin header of `null` returns 403. Also assert `docs/API.md` is not rewritten.
- Expected now: status 500.
- Done-check: `node --test test/server.test.js` shows only that test failing.

### T-5 Malformed Origin returns 403
- Goal: an Origin that cannot be parsed is treated as foreign.
- Files: `src/server.js` (the Origin check near line 87): parse inside a `try`; on failure take the same refusal path as a foreign Origin.
- Done-check: `node --test test/server.test.js`, then `npm test`. All pass. Removing the origin check makes the test fail with 200; leaving the parse unprotected makes it fail with 500.

### T-6 Server control tests: body cap, static confinement
- Goal: DR-8 items 1 and 2.
- Tests (test-only; written to fail when the control is removed):
  - Body cap: a valid JSON object over 4096 bytes returns 400 with "Request body is too large".
  - Static confinement: create a temporary web directory and a sibling `.html` file outside it, start the app with that directory, request the sibling through an encoded parent path, expect 404.
- Files: `test/server.test.js`. No change to `src/server.js` unless a test shows the control is missing; if so, stop and report to the person.
- Done-check: `node --test test/server.test.js`, plus the control-removal check for each.

### T-7 Symlink confinement test with junction fallback
- Goal: DR-8 item 5; the test must run on Windows without the symlink privilege.
- Test: in `test/paths.test.js`, when the symlink call is refused, create a directory junction instead; assert a path through the link that leaves the root is refused. No skip on this host.
- Done-check: `node --test test/paths.test.js` shows the test ran (not skipped). Control-removal check: without `realpath` resolution the test fails.

### T-8 Short force flag test
- Goal: DR-5. FR-16 names the short force flag and no test covers it.
- Test: in `test/claude-hooks.test.js`, a PreToolUse Bash call with a push using the short force flag returns deny; a normal push is allowed. Build the command string in the test from parts so the file holds no literal force-push command.
- Files: `test/claude-hooks.test.js` only. The hook scripts are not touched.
- Done-check: `node --test test/claude-hooks.test.js`. Control-removal check on a scratch copy only (the hook scripts are protected; do not edit them).

### T-9 MCP server URL pin and no `dependencies` key
- Goal: DR-6 and NFR-1.
- Tests: in `test/claude-config.test.js`, the two server URLs in `.mcp.json` equal the current values (read them from the file in this task and write them as constants); `package.json` has no `dependencies` key.
- Done-check: `node --test test/claude-config.test.js`. Changing a URL in a scratch copy makes the pin fail.

### T-10 CLI unknown option exits 2
- Goal: FR-8, DR-8 small gap.
- Test: in `test/cli.test.js`, `node src/cli.js` with an unknown option exits 2 and prints a message that names no file content.
- Done-check: `node --test test/cli.test.js`.

### T-11 README check and update
- Goal: README states only what commands showed.
- Work: run `npm test` and read the count; compare with `README.md` (it states 53 tests in the command table). Update the number to the printed count, or say "see `npm test` output" if you prefer no number. Check the other README commands against `package.json` scripts, and the SDLC and hook notes against `CLAUDE.md`. Do not edit `docs/API.md`.
- Done-check: `npm test` output count matches the README line; `git diff README.md` shows only intended lines; a search of `README.md` for the placeholder words returns nothing.

### T-12 Evidence run
- Goal: real output for step 7 (FR-19, FR-20, FR-21). Counts 53 and 11 are targets; record the printed counts and mark any mismatch.
- Procedure, in order, each with command, exit code, full output and UTC time saved under `docs/verification/codemie-<timestamp>/`:
  1. Record the audit log line count and `git status --short` for the protected hook, settings and `.mcp.json` paths (DR-4, DR-10, DR-1).
  2. `npm test`.
  3. `npm run test:e2e` (Playwright needs Chromium; if missing, record the failure and the install command, do not fake a result).
  4. `npm run build`; print the `npm` and `tar` versions.
  5. Confirm the port is free (DR-9), then `npm run deploy:local`; read `.deploy/server.log` for the start line, confirm the pid in `.deploy/server.pid` is alive, request `/api/health` and record `{"status":"ok"}`.
  6. `npm run stop:local`.
  7. Record the audit log count again; cite it only as "these tools ran" (DR-10).
  8. Model name: the one observed in the session or from `codemie profile status`, else "not observed" (FR-21).
- Done-check: every output file exists and contains the printed output; the exit codes match what was printed.

## Control-removal check (NFR-7)

For each test-only task (T-6 to T-10) and for T-3, show once that the new test fails when the control is removed: copy the file under test to a scratch location, or edit a scratch copy of the repo, remove the control, run the test, and show the failure. Restore and show `git diff --stat src/` lists only the files in T-3 and T-5. Do not remove a control in the working tree and leave it. Recorded exceptions (no test can fail): atomic-write fault case (DR-8 item 3) and the sync queue (DR-18); step 6 reads the code, step 7 states the exception.

## Definition of done

1. T-1 to T-12 complete in order, each test shown failing before its code, and each done-check run with its real output shown.
2. `npm test` exits 0. The count comes from the command output, not from this plan.
3. `npm run test:e2e`, `npm run build` and `npm run deploy:local` run with exit code and output saved; `/api/health` returns `{"status":"ok"}`; any failure is stated plainly.
4. Product code changed only in `src/sync.js`, `src/quality.js` and `src/server.js`. `git diff --stat` shows no change to the hook scripts, the Copilot hooks directory, the Claude Code settings files, `docs/API.md` or `docs/sdlc-status.md`.
5. `package.json` still has no `dependencies` key; `web/` has no `innerHTML`, `eval` or inline script.
6. Every security control in `docs/design-review.md` that this plan touches has a test that fails when the control is removed, or a recorded exception.
7. `README.md` matches the commands and counts observed.
8. No placeholder text in the new or changed documents.
9. The implementer stops after each batch for the person's approval, and the person records the step 5 gate.

## Traceability

| Finding | Tasks | Change |
| --- | --- | --- |
| DR-7 | T-2, T-3 | code |
| DR-11 | T-4, T-5 | code |
| DR-5 | T-8 | test |
| DR-6 | T-9 | test |
| DR-8 | T-6, T-7, T-10 | test |
| DR-4, DR-9, DR-10 | T-12 | process |
| FR-19 to FR-21 | T-12 | evidence |
| NFR-1, NFR-6, FR-8 | T-9, T-2, T-10 | test |

## Deferred to the person (outside the pipeline, not in scope)

- Hook and settings changes: Bash branch and case-insensitive match in the protected-path rule, more force-push forms, handler registration by project-directory variable, protecting `.mcp.json`, `CLAUDE.md`, commands and instruction files (DR-1, DR-4, DR-5, DR-6).
- Explicit tool lists for agents that use MCP tools (DR-2).
- Filtered environment and pid check in the deploy scripts; `frame-ancestors 'none'` (DR-20, DR-21).
- Drift in `docs/lld.md`, `docs/hld.md` and `docs/wireframes.md` (architecture section 13).

## Decision for the person

Create the Jira sub-tasks T-1 to T-12 under SUP-46? D-7 says no Jira writes, so the planner did not. If you allow it, say so and the planner will create them and replace the Jira column with the sub-task keys.
