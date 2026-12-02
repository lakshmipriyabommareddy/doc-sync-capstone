# Review report: SUP-46

Step 6 of the agentic SDLC. Agent: `code-reviewer`. Status: approved on 2026-12-02 by Bomma Reddy Lakshmi Priya (recorded in `docs/sdlc-status.md`).

Decisions at the gate:
- F-1: accepted. The changes to `src/cli.js` and `scripts/sync-claude.mjs` are recorded deviations from the plan scope.
- F-2 and F-3: to be fixed before step 7, tests first.
- F-4 and F-5: recorded as follow-ups, not fixed in SUP-46.

Scope: the uncommitted working-tree change against `docs/requirements.md`, `docs/design-review.md` (DR-n) and `docs/impl-plan.md`. I read the diff and the final code. I changed no source, test, hook or settings file.

## Verdict

**Approve with conditions.** DR-7 and DR-11 are implemented correctly and their tests fail when the control is removed. There is no Critical or High finding. One Medium finding (F-1, unplanned scope) must be resolved before merge.

## Evidence

| Command | Result |
| --- | --- |
| `npm test` | tests 62, pass 62, fail 0, skipped 0 (run in this session) |
| `npm run check:claude` | "Claude files are up to date (16 files)" |
| `git diff` of `.claude/agents/planner.md` | empty; the `M` status on `.claude/` files is line-ending noise (git warns "LF will be replaced by CRLF") |
| `git status` on the hook scripts, Copilot hooks, Claude settings, `docs/API.md` | no change |
| Placeholder scan of the five new SDLC documents | no match |
| CLI probe: source with method `Bearer` and path `abc123def` | exit 1, `error: Rendered document contains a secret pattern: API.md`; previous `docs/API.md` unchanged; no temp file left |
| CLI probe: unknown option | exit 2 |

### Control-removal probes (scratch copy in the temp directory; working tree untouched)

| Control removed | Test result |
| --- | --- |
| DR-7 pre-write scan in `src/sync.js` | DR-7 test fails (1 failure) |
| DR-11 try/catch around `new URL` | DR-11 test fails (Origin `null` gives 500) |
| Origin check (host not in allowed set) | DR-11 and D2 tests fail |
| Static `inside` check, `src/server.js:133` | DR-8 static confinement test fails |
| Body cap, `src/server.js:40-43` | DR-8 body cap test fails |
| `realpathSync` in `src/paths.js:16` | DR-8 symlink/junction test fails; it ran, not skipped |

Each new security test fails when its control is removed. DR-8 items 3 (atomic write) and 4 (queue) stay recorded exceptions; I read the atomic write (`src/sync.js:84-90`): temp file, rename, `finally` removes the temp file. Correct.

## Findings

| ID | Sev | Must fix | Location | Summary |
| --- | --- | --- | --- | --- |
| F-1 | Medium | Yes | `src/cli.js:7-31`, `scripts/sync-claude.mjs:19,57,62,77` | Changes outside the approved plan |
| F-2 | Medium | No (should) | `scripts/sync-claude.mjs:71-73` | Line-ending check is asymmetric |
| F-3 | Low | No | `src/cli.js:28` | CLI echoes user-supplied option text |
| F-4 | Low | No | `src/sync.js:5`, `src/quality.js:5,9` | Circular import |
| F-5 | Low | No | `test/server.test.js` | No API-level test for DR-7 |
| F-6 | Info | No | `docs/sdlc-status.md` | Approvals for steps 1 to 5 need the DR-3 check |
| F-7 | Info | No | `README.md:20`, FR-20 | Test count differs from the target |

### F-1 (Medium, must fix): unplanned changes to `src/cli.js` and `scripts/sync-claude.mjs`

- Evidence: `docs/impl-plan.md` scope says "Nothing else in `src/`, `web/` or `scripts/` changes", and Definition of done 4 says product code changes only in `src/sync.js`, `src/quality.js` and `src/server.js`. T-10 is test-only. The diff also changes `src/cli.js` (moves `parseArgs` into the `try`, so an unknown option exits 2 with a message instead of an uncaught throw) and `scripts/sync-claude.mjs` (normalises line endings to LF). Neither is in the design review or the plan.
- Assessment: the `cli.js` change is correct and fixes a real FR-8 gap (exit code 2). The generator change is harmless. Both break the stated scope rule (D-2) without a recorded decision.
- Fix: record both as deviations (for example in the step 5 notes or the pull request) and have the person accept them at this gate, or revert them and drop T-10's code dependency. No code change is needed if accepted.

### F-2 (Medium, should fix): `check:claude` compares raw file text with LF text

- Evidence: `scripts/sync-claude.mjs:71-73` reads the existing file unchanged and compares it with LF content, while line 77 now writes LF. This host has `core.autocrlf=true` and there is no `.gitattributes`; git warns that LF will become CRLF. The check passes now only because the working files are LF. A fresh Windows checkout gets CRLF, so `check:claude` and the `claude-config` test would report the files as stale.
- Fix: apply `toLf` to `current` in the check, or add a `.gitattributes` that pins `.claude/` and `.github/` to `eol=lf`.

### F-3 (Low): unknown-option message echoes input

- Evidence: `src/cli.js:28` prints `error.message` for `ERR_PARSE_ARGS_UNKNOWN_OPTION`; the message includes the option text as typed. An option such as `--token=<value>` would print the value. NFR-4 and the JavaScript instructions say errors never print content.
- Fix: print a fixed message with the option name only (strip anything after `=`), or `unknown option`.

### F-4 (Low): circular import between `sync.js` and `quality.js`

- Evidence: `src/sync.js:5` imports `lineContainsSecret` from `src/quality.js`, and `src/quality.js:5` imports from `src/sync.js`. It works because both are used only at call time, and 62 tests pass. It is fragile. The new JSDoc and function also sit between constants (`src/quality.js:7-13`).
- Fix: move `lineContainsSecret` into `src/redact.js`, next to `containsSecret`, and import it from both.

### F-5 (Low): DR-7 has no API-level test

- Evidence: the DR-7 test is in `test/sync.test.js` only. No test shows the server refuses such a source, leaves the file, and records an `error` history row (FR-11).
- Fix: add one `test/server.test.js` case with a temporary source that forms the joined secret heading. Optional; the control itself is covered.

### F-6 (Info): gate rows

- Evidence: `docs/sdlc-status.md` shows steps 1 to 5 `approved` with a person's name and date; step 6 is `pending`. I cannot tell from the diff who typed them.
- Action: per DR-3, the person confirms the diff of this file is their own entries.

### F-7 (Info): test count

- Evidence: `README.md:20` says 62, which matches the `npm test` output of this session. FR-20 names 53 as a target. Step 7 reports the printed count (62) and marks the difference. The other README lines are unchanged and were not re-run here.

## Seven areas

| Area | Result |
| --- | --- |
| Correctness | DR-7 and DR-11 correct; shared line rule used by both paths. F-1 notes unplanned but correct edits. |
| Security | DR-7 pre-write scan and DR-11 Origin 403 hold under probes. Static confinement, body cap and symlink confinement are tested. F-3 is the only leak path (Low). |
| Error handling | Errors name a file, not content; old file kept on failure; exit codes 1 and 2 verified. |
| Tests | Every new security test fails with its control removed. Failing-first output is not recorded in the repository; I could not confirm test-first order (the plan asks for it). |
| Code clarity | F-4. |
| DRY | The two secret line checks are now one helper. |
| Dependency safety | No `dependencies` key (new test); no new package; no change to `package.json`. |

## Must be fixed before merge

1. F-1: record the `src/cli.js` and `scripts/sync-claude.mjs` deviations and get the person's acceptance, or revert them.

Should fix (not blocking): F-2, F-3, F-4.
