# Demo briefing: Automated Documentation Sync (Agentic SDLC)

Presenter notes for the capstone demo. Covers the product, the agentic SDLC, every agent, skill, hook, prompt and MCP server, the live results, and the challenges we met. Facts were checked against the files in this repository on 29 Nov 2026.

## 1. The 60-second story

- **Problem:** API documentation drifts from the API. Someone has to copy the endpoint list by hand, and secrets can leak into the docs.
- **Product:** `sources/billing-api.json` is turned into `docs/API.md` (method, path, summary, auth, owner per endpoint). Missing or secret-looking values are shown as `Not Found`. A local web console and a REST API run the same sync, and every sync is recorded.
- **Process:** the product was built through an agentic SDLC. Each of the eight steps is done by a specialist AI agent, and a human approves each step before the next one starts. Jira is the system of record, and MCP servers connect the agents to Jira and GitHub.
- **Constraint we set:** Node.js only. No Python anywhere in the runtime, the tooling or the SDLC.

## 2. Context: why two demos and where things live

| Item | Value |
| --- | --- |
| Jira site | `lakshmipriya-bommareddy.atlassian.net` |
| Jira project | `SUP` (the capstone asked for `mm-learning-group-1`, which does not exist on this site) |
| Copilot demo ticket | `SUP-1` with sub-tasks `SUP-2` to `SUP-9`, `SUP-26` to `SUP-30` |
| Cursor demo ticket | `SUP-31` (epic) with sub-tasks `SUP-32` to `SUP-45` |
| GitHub repository | https://github.com/lakshmipriyabommareddy/doc-sync-capstone (`main` holds the Node.js project) |
| Old Python version | branch `archive/python-main` (kept, not used) |
| Branch used for the Cursor run | `demo/cursor` (same commit as `main`) |

Two demos were planned: GitHub Copilot in VS Code on `SUP-1`, and Cursor on `SUP-31`. The Copilot run stopped when the monthly Copilot credit limit was reached (it resets on 1 Dec 2026), so the full run was done in Cursor.

## 3. The product in numbers

| Thing | Value |
| --- | --- |
| Unit and integration tests | 40 (`node:test`), all pass |
| Browser tests | 11 (Playwright), all pass |
| Functional requirements | FR-1 to FR-13 |
| Non-functional requirements | NFR-1 to NFR-8 |
| Runtime dependencies | 0 (Node.js standard library) |
| Dev dependency | Playwright only |
| `npm audit` | 0 vulnerabilities |
| Build output | `dist/agentic-sdlc-doc-sync-1.0.0.tgz` with a sha256 manifest |
| Local deploy | `http://127.0.0.1:3000`, health check at `/api/health` |

Security controls the demo can show:
- Secret values (bearer tokens, basic auth, JWT, API keys, cloud and GitHub tokens, private keys) become `Not Found`. Descriptive text such as `Bearer token required` is kept.
- Source text is shown as text, never as HTML.
- The server listens on loopback only, checks Host and Origin, and only writes `docs/*.md` files.
- Output is written atomically, and a bad source leaves the old `docs/API.md` untouched.
- Every sync is recorded in SQLite (the last 500 runs), with an in-memory fallback.

## 4. The eight-step agentic SDLC

| Step | Agent | Output | Jira sub-task | Human gate question |
| --- | --- | --- | --- | --- |
| 1 Requirements | `requirements-analyst` | `docs/analysis.md`, `docs/requirements.md` | SUP-32 | Are the requirements and answers correct? |
| 2 Architecture | `architect` | `docs/architecture.md`, `hld.md`, `lld.md`, `wireframes.md` | SUP-33 | Is the design acceptable? |
| 3 Design review | `design-reviewer` (read only) | `docs/design-review.md`, amendments to architecture | SUP-34 | Do you accept the decisions? |
| 4 Plan | `planner` | `docs/impl-plan.md` | SUP-35 | Is the order and scope right? |
| 5 Implementation | `implementer` with `test-automation` | code, tests, features, e2e | SUP-36, SUP-37, SUP-41 | Approve each task's diff |
| 6 Review | `code-reviewer` (read only) | `docs/review-report.md` | SUP-38 | Which findings must be fixed? |
| 7 Verify | `verifier` (read only) with `deployer` | `docs/verification-report.md`, `dist/` | SUP-42, SUP-40, SUP-43 | Is the evidence sufficient? |
| 8 Pull request | `pr-author` | `docs/pull-request.md`, `CHANGELOG.md` | SUP-44 | Open the pull request? |

The `sdlc-orchestrator` agent runs the whole sequence for a ticket. It stops at every gate. `SUP-39` (documentation) and `SUP-45` (the demo itself) are tracked as sub-tasks but are not gates.

How approval works: only the person can approve. The agent writes the approval, the approver's name and the date into `docs/sdlc-status.md` after the person says so. Each approval is also written as a comment on the matching Jira sub-task.

## 5. The agents (11)

There are two copies of each agent: `.github/agents/*.agent.md` (Copilot) and `.cursor/agents/*.md` (Cursor). The Cursor copies are generated from the Copilot ones with `npm run sync:cursor`, so both tools share one set of definitions.

| # | Agent | Step | Read only | Tools | What it does (say this in the demo) |
| --- | --- | --- | --- | --- | --- |
| 1 | `requirements-analyst` | 1 | no | read, search, edit, Atlassian | Reads the Jira story and sub-task, asks clarifying questions in one batch, and writes the requirements with IDs (FR, NFR), decisions and out-of-scope items. |
| 2 | `architect` | 2 | no | read, search, edit | Writes the architecture with a Mermaid component diagram, technology choices (Node.js standard library only), data flow, error handling and the REST API table. |
| 3 | `design-reviewer` | 3 | yes (source) | read, search, edit | A sceptical reviewer. Finds security, failure-mode, concurrency and testability issues (D1 to D7), records a decision for each, and appends them to the architecture. It edits only its review and the architecture amendments section. |
| 4 | `planner` | 4 | no | read, search, edit, Atlassian | Turns the approved design into ordered tasks (T1 to T8) with files, Jira keys and "blocked by". Tests come before the code they cover. |
| 5 | `implementer` | 5 | no | read, search, edit, execute, GitHub, Atlassian | Works task by task: writes the failing test, implements, runs `npm test`, shows the diff, and waits for approval before the next task. Never edits hook files. |
| 5 | `test-automation` | 5 | no | read, search, edit, execute | Writes the Gherkin scenarios and the matching Playwright tests, then runs them. |
| 6 | `code-reviewer` | 6 | yes (source) | read, search, execute, edit | Reviews the change in seven areas (correctness, security, error handling, test coverage, clarity, DRY, dependency safety). It runs probes, not only reads code, and records findings with severity. Only edits its report. |
| 7 | `verifier` | 7 | yes (source) | read, search, execute, edit | Runs the unit, integration and browser tests, the build, and the quality check, and writes the verification report with real output. |
| 7 | `deployer` | 7 | no | read, search, execute | Builds the `.tgz`, deploys it locally, and checks `/api/health`. |
| 8 | `pr-author` | 8 | no | read, search, edit, GitHub, Atlassian | Writes the pull request description (Summary, Changes Made, Test Evidence, Known Limitations, Reviewer Checklist) and the changelog. Opens the pull request only when the GitHub server is connected. |
| all | `sdlc-orchestrator` | all | no | read, search, edit, agent, Atlassian, GitHub | Runs the eight steps for one ticket, delegates each to the specialist, and stops at every human gate. |

Demo line for the read-only agents: "The reviewers cannot change the product code. They can only write their own report. That stops a reviewer from quietly fixing its own findings."

## 6. The skills (5)

Skills are reference instructions that an agent reads before a step. They live in `.github/skills/<name>/SKILL.md`.

| Skill | Used by | What it contains |
| --- | --- | --- |
| `jira-intake` | `requirements-analyst` (step 1) | How to read a Jira story and its sub-tasks, find gaps (fields, missing values, empty lists, secrets, errors, output location, scope), and ask all questions in one batch. |
| `sdlc-pipeline` | `sdlc-orchestrator`, the run prompt | The table of the eight steps: agent, output, gate question, and the rules (resume at the first step not approved, comment on Jira after each approval, report failures). |
| `gherkin-playwright` | `test-automation` (step 5) | How to write Gherkin scenarios and match each one to a Playwright test, and how UI behaviour is tested. |
| `security-review` | `design-reviewer` (step 3), `code-reviewer` (step 6) | Checklist: file writes limited to `docs/*.md`, real-path confinement, loopback only, JSON-only POST, Host and Origin checks, `textContent` only, CSP, secret handling, no runtime dependencies. |
| `pr-template` | `pr-author` (step 8) | The pull request template with the five required sections and the reviewer checklist. |

Also in the repository: `doc-sync-review` (a review skill from the earlier Python run on `main`, now in `archive/python-main` history only if you need it).

## 7. The hooks

Hooks run automatically at fixed points in a Copilot session. They are defined in `.github/hooks/sdlc-hooks.json` and implemented in `scripts/hooks/sdlc-hook.mjs`.

| Event | What runs | What it does |
| --- | --- | --- |
| `sessionStart` | `sdlc-hook.mjs sessionStart` | Reads `docs/sdlc-status.md` and gives the session the current gate table, so the agent knows where the run stands. |
| `subagentStart` | `sdlc-hook.mjs subagentStart` | Adds the human gate rule to the subagent: finish the step, show the artefact, wait for approval, never approve for the person. Logs the event. |
| `preToolUse` | `sdlc-hook.mjs preToolUse` | Checks each tool call before it runs (see the three guards below). |
| `postToolUse` | `sdlc-hook.mjs postToolUse` | Appends the tool event to `.sdlc/audit.log`. |

The three guards in `preToolUse`:
1. **Credentials:** a tool call that contains a token-shaped string (GitHub tokens, AWS keys, Atlassian tokens, Stripe and Slack keys, JWT-like values, private keys) is denied, and the agent is told to use an environment variable instead.
2. **Protected files:** editing `.github/hooks/` or `scripts/hooks/` during a run is denied. Reading them is allowed.
3. **Force pushes:** `git push --force` (and `-f`) is denied.

Fail-open design: if the hook script crashes or receives empty input, it prints `{}` and the session continues. A broken hook must never block the demo. The tradeoff is stated openly: a crashed hook means the guards do not run for that call.

Test coverage: `test/hooks.test.js` has 5 tests (ordinary calls allowed, credentials denied, hook files cannot be edited but can be read, force pushes denied, malformed input fails open).

Switching hooks off and on: `npm run hooks:off` and `npm run hooks:on` (used when Node was not yet on the PATH during setup).

Cursor has no hook system in this project. The same guards are written into the Cursor rule (`.cursor/rules/sdlc.mdc`), so the model follows them but nothing enforces them. Say this openly in the demo.

## 8. The prompts and commands

| Tool | Name | Where | What it does |
| --- | --- | --- | --- |
| Copilot | `/run-sdlc` | `.github/prompts/run-sdlc.prompt.md` | Starts the pipeline for a ticket (default `SUP-1`). Hands the work to the `sdlc-orchestrator` agent and follows the `sdlc-pipeline` skill. |
| Cursor | `/run-sdlc` | `.cursor/commands/run-sdlc.md` | Starts the pipeline for `SUP-31`. Reads the ticket and sub-tasks, resumes at the first unapproved step, runs the matching subagent, and stops at each gate. |
| Cursor | `/approve-step N <name>` | `.cursor/commands/approve-step.md` | Records an approval for step N in your name and the date, comments on the sub-task in Jira, and starts the next step. |

Rules (always on in Cursor):
- `.cursor/rules/sdlc.mdc` (always applied): the eight steps, the human gates, the MCP fallback, the no-Python rule, and the guards that replace the Copilot hooks.
- `.cursor/rules/javascript.mdc`: coding conventions for `src`, `web`, `scripts` and `test`.

Instructions for Copilot: `.github/copilot-instructions.md` (rules for every agent, the commands table) and `.github/instructions/*.instructions.md`.

Demo line: "One definition, two tools. The Copilot agents are the source. Cursor gets generated copies, so the two never drift."

## 9. The MCP servers

Configured in `.cursor/mcp.json` (Cursor) and `.mcp.json` (Copilot):

| Server | URL | How it signs in | Status in our runs |
| --- | --- | --- | --- |
| `atlassian` | `https://mcp.atlassian.com/v2/mcp` | Browser sign-in on first use | Working. Read `SUP-31` and its 14 sub-tasks; read comments; added comments to `SUP-32` to `SUP-45`; attached files; moved 11 sub-tasks to Done. |
| `github` | `https://api.githubcopilot.com/mcp/` | Personal access token in the environment variable `GITHUB_PAT` (never in the file) | Not connected inside the Cloud Agent. Authorization was declined several times. Git access to the repository worked through the agent's git credentials, so the code was pushed without the GitHub server. |

Live MCP results (also in `docs/verification/mcp-live-results.json`):
- Atlassian read `SUP-31`: pass.
- Atlassian list sub-tasks (`parent = SUP-31`): pass, 14 sub-tasks.
- Atlassian comments on `SUP-32` to `SUP-45`: pass.
- Atlassian attachments on `SUP-31`: pass.
- Atlassian transitions (`transitionId 61` = Done): pass for 11 sub-tasks.
- GitHub: not run through the MCP server. The repository was pushed with git.

## 10. The timeline of the Cursor run (29 Nov 2026, IST)

Times are IST (29 Nov 2026), converted from the commit timestamps, which are stored in UTC.

| Time (IST) | What happened |
| --- | --- |
| 8:10 PM | Cursor setup verification saved (commit `4cc986f`). |
| 8:13 PM | Step 1 requirements written (`e46999a`). The questionnaire was cancelled, so the recommended answers were used as assumptions. |
| 8:34 PM | Step 1 approved by the user in their name (`323b40c`). |
| 8:35 PM | Step 2 architecture written (`9f533c5`). |
| 8:52 PM to 8:54 PM | Showcase generator added (`efface4`). The user approved steps 2 to 8 in one message ("take all as approved and proceed"), and steps 3 and 4 were recorded (`380ee31`). |
| 8:56 PM to 8:58 PM | Step 5 badge built test-first: five browser tests failed first, then all eleven passed (`f8982d8`). Step 6 review (`b9ab43b`), steps 7 and 8 (`cf414ac`) and the final showcase (`a5086c6`) followed within two minutes. |
| 9:30 PM | Pull request delivered as a patch, Jira transitions recorded (`303fbab`). |
| About 9:50 PM to 10:20 PM | GitHub: the first push attempts failed, then access was granted and the branch was pushed. The repository's `main` held an older Python version, so it was saved as `archive/python-main` and replaced. |
| 10:21 PM | Verification outputs from the GitHub `main` run saved (`8d9c011`). |

## 10a. Checksums that changed

The build writes `dist/agentic-sdlc-doc-sync-1.0.0.tgz` and records its sha256. The value changed each time the packaged files changed. Times are IST.

| # | sha256 of the tarball | Recorded in | When | Why it changed |
| --- | --- | --- | --- | --- |
| 1 | `7ec2fe65f1c4cc42c10159340a3c699b2a3dd1908ab2de4eb9ccebe098dcfe84` | `docs/previous-run/verification-report.md` and `pull-request.md` | 27 Nov, 8:53 PM (SUP-1, Copilot run) | First build of the project, before the Cursor run. |
| 2 | `85d76ef544df7134cc34892836351b45549c324e14d4a7508b884175956e2118` | `docs/verification/npm-build.txt`, `docs/previous-run/verification-report.md` (line 60) | 29 Nov, 8:10 PM (commit `4cc986f`) | Cursor setup verification. The Windows build fix (`npm pack` through Node), the symlink test change and the verify script were added. |
| 3 | `1928063ec67de57b3b948ead651d59d90c7e7d3ee75463d0c9933669b490a60d` | `docs/cursor-showcase.md` at commit `efface4` | 29 Nov, 8:52 PM | First showcase run, after the architecture and plan documents were added. |
| 4 | `91c49f8343741cca6964bd53b392a4efc1f0407b88c73b8d915f422463802970` | `docs/verification-report.md`, `docs/pull-request.md` (commit `cf414ac`) | 29 Nov, 8:57 PM (step 7) | The Not Found badge, the tests and the review report were added. |
| 5 | `02d17eb7d8c4979ec6b277b4520e20580b5a849f873299f0c42e68bd16ceeb2d` | `docs/cursor-showcase.md`, `docs/verification/github-main-report.md`, `docs/verification/github-run-20261129T165127Z/npm-build.txt` | 29 Nov, 8:58 PM and again on the GitHub `main` run, 10:21 PM | The changelog was updated in step 8. The same value on a fresh clone of GitHub `main` shows the build is reproducible. |

For the demo, quote #5. It is the current value, and it matched on a fresh clone of `main`. Do not change the briefing again, but note that no checksum was ever edited by hand: each one was printed by `npm run build`.

## 11. Challenges we faced (and what we did)

Be open about these in the demo. They show the process working, not failing.

| # | Challenge | What happened | What we did |
| --- | --- | --- | --- |
| 1 | Copilot monthly credit limit | Copilot stopped answering with "You've reached your monthly credit limit... reset on Dec 1, 2026". | Moved the full run to Cursor. The Copilot side is documented and its hook code is tested, but the Copilot agents were not run to the end in VS Code. |
| 2 | Copilot pre-tool hook blocked MCP calls | The `preToolUse` hook failed closed when Node was not on the PATH, so tool calls were blocked. | Made every hook wrapper fail-open (if the script fails, it prints an empty decision `{}`), set the working directory, and added `hooks:off` and `hooks:on`. |
| 3 | Windows PowerShell blocked npm | `npm.ps1` was blocked by the execution policy. | Set the execution policy for the current user to RemoteSigned, or used `npm.cmd`. |
| 4 | Windows could not create symlinks | The symlink test failed with `EPERM` without Developer Mode. | The test now skips with a message when Windows denies symlink creation. |
| 5 | `npm pack` failed on Windows | `.cmd` files cannot be spawned directly on Windows without a shell. | The build calls `npm_execpath` through `node`. |
| 6 | Wrong folder and duplicate copies | Terminals were in `C:\`, or in a `(1)` copy with an old `package.json`, so `npm run verify:cursor` said "Missing script". | Used a fresh extraction of the zip and ran commands only from the folder that contains `package.json`. |
| 7 | Unzipped copies had no git history | The zip has no `.git` folder, so git commands failed in the unzipped folder. | Ran `git init` and committed, or used the git bundle on SUP-31, which carries the full history. |
| 8 | Jira project did not exist | The capstone named `mm-learning-group-1`, which does not exist on the site. | Used the existing `SUP` project. SUP has no Epic issue type, so a Task acts as the epic. |
| 9 | Confluence returned 404 | The site does not have Confluence enabled for this API. | Wrote paste-ready pages in `docs/confluence-pages.md`. Recorded as a limitation. |
| 10 | Clarifying questions | The requirements questionnaire was cancelled. | Used the recommended answers as assumptions, marked them "awaiting confirmation" in `docs/requirements.md`, and the approver accepted them. |
| 11 | Jira transitions by name | `transitionJiraIssue` could not resolve a transition name. | Used the transition ID (61 = Done) from `listJiraIssueTransitions`. |
| 12 | GitHub MCP would not authorize | Authorization was declined several times, and the server reported `needsAuth`. | Used a fallback: a patch file, then a git bundle, then git access to the repository. The pull request itself is still open (see section 13). |
| 13 | Pushing to GitHub failed at first | The bundle clone ran in the wrong folder, so the branch did not exist when the push ran. Then the repository reported that it was not accessible. | Found the bundle file, cloned again, and once access was granted, pushed the branch. |
| 14 | The repository already had history | `main` held an older Python version, with a different history, so the branches could not be compared. | Did not force anything. Saved the old `main` as `archive/python-main`, then replaced `main` with the Node.js project after the decision to remove Python. |
| 15 | Cursor extension confusion | A third-party VS Code extension called CursorCode hung on "thinking". | Reloaded the window and used the terminal for the checks. It is not the Cursor app. |
| 16 | Build checksum changed | The step 7 build recorded sha `91c49f83...` (all five values are in section 10a). The changelog was updated in step 8, and it is inside the tarball, so the checksum changed. | The latest tarball sha is `02d17eb7d8c4979ec6b277b4520e20580b5a849f873299f0c42e68bd16ceeb2d`. Both values are in the reports, with the reason. |
| 17 | Approval was not individual for steps 2 to 8 | The user approved them in one message. | Recorded it honestly in `docs/sdlc-status.md`. Each step was still executed and checked. |

## 12. Live demo script (about 15 minutes)

Before the demo, reset the gates so the run starts at step 1. In the Cursor terminal run `npm run demo:reset:cursor`. It moves the step documents into `docs/previous-run/` and sets every gate back to pending. Run `npm run demo:restore` afterwards to get the finished documents back.

1. **Open the repository** on GitHub: `main` (the project) and `archive/python-main` (the old version).
2. **Show the rules:** Cursor Settings, Rules, `sdlc.mdc` on. Explain the eight gates and the no-Python rule.
3. **Show the MCP servers:** Cursor Settings, Tools and MCP. `atlassian` connected. Say what `github` does and what was not connected.
4. **Show the epic:** open `SUP-31` in Jira and its sub-tasks `SUP-32` to `SUP-44`. Point to the comments on each.
5. **Run `/run-sdlc SUP-31`** in Agent chat. Let the requirements step run, then show `docs/requirements.md` and the decisions table.
6. **Approve** with `/approve-step 1 <your name>`. Show `docs/sdlc-status.md` and the Jira comment on `SUP-32`.
7. **Show the agents:** `docs/cursor-showcase.md`, section 1, then the read-only agents.
8. **Show the skills and the hooks:** `docs/cursor-showcase.md`, section 4 and this briefing, section 7. Explain the Copilot hooks versus the Cursor rule.
9. **Show the badge:** `docs/images/not-found-badge.png`, or run `npm start` and open `http://127.0.0.1:3000`. The header shows `1 field Not Found`.
10. **Show the proof:** `docs/verification/github-main-report.md` (40 unit tests, 11 browser tests, the build, the local health check).
11. **Close with the challenges** (section 11). Keep it to three: the Copilot credit limit, the Windows setup, and the GitHub authorization.

## 13. What is not done (say this plainly)

- **Pull request:** not opened on GitHub. The project is now on `main`, so no pull request is needed for the demo. A pull request against `archive/python-main` would not be meaningful.
- **Cursor desktop app:** the agent ran in a Cursor Cloud Agent, not on the presenter's laptop. The sign-in, the slash commands and the subagent list must be shown live. The checklist is in `docs/verification/cursor-*.md`.
- **Copilot run:** it got through most of the steps, then stopped at the step 8 question about the GitHub target repository, because of the credit limit. The Copilot agents were not taken to the end in VS Code.
- **Confluence:** not published (404 on this site). Paste-ready text is in `docs/confluence-pages.md`.
- **Requirement decisions 1 to 5:** assumed, awaiting confirmation.
- **Windows:** the tests ran on Linux in the cloud. The Windows build and tests were run earlier on the presenter's machine. Windows path handling was tested with Windows-style strings.
- **Hooks in Cursor:** not enforced. The guards are rules the model follows.

## 14. Likely questions and short answers

| Question | Answer |
| --- | --- |
| Why no Python? | It was a requirement. The first version used Python, and the capstone asked for a Node.js solution with no Python orchestrator. |
| Who approves? | Only the person. The agents never approve. The approver's name and date are written only after the person says so. |
| What if an agent fails? | It must say so and record the limitation. The gate tracker shows it. |
| How do you know the tests were not faked? | The outputs are saved in `docs/verification/` and `docs/verification-report.md`, and they can be re-run with `npm test` and `npm run test:e2e`. |
| Why is the badge count correct? | It is the sum of the `notFound` lists from `GET /api/endpoints`. The same data drives the table highlight. Design review D1 chose this. |
| Can a secret leak? | Secret-looking values become `Not Found` in the document, the API, the history and the console. The hooks deny credential-shaped tool calls. Twelve probes in the code review checked this, including traversal, secret handling, cross-origin requests and the content security policy. |
| Why is the sha different from step 7? | The tarball includes the README and changelog, which changed after step 7. The latest sha is the one to use. |
| What would you do next? | Connect the GitHub server for pull requests, publish to Confluence once it is enabled, and run the Copilot demo to the end. |
