# Analysis: SUP-46

Step 1 of the agentic SDLC. Status: approved on 2026-12-02 by Bomma Reddy Lakshmi Priya, with the recommended answers to Q1 to Q8 accepted.

## Inputs

- SUP-46 read through the Atlassian MCP: 0 comments, 0 sub-tasks, no Confluence link.
- `docs/codemie-demo.md`, both previous runs (`docs/previous-run/`, `docs/previous-run-sup31/`), and the code (`src/*`, `web/app.js`, the hook scripts, the Claude Code settings file, `package.json`).

## Baseline

The generator, API, console, history, build and deploy already exist. SUP-46 repeats the SDLC with CodeMie and Claude Code.

## Acceptance criteria

- AC-1: `docs/API.md` is generated with the SUP-1 rules.
- AC-2: every step has an artefact and a recorded approval.
- AC-3: hooks deny credentials, edits to hook and settings files, and force pushes, and append to the audit log.
- AC-4: the test, e2e, build and deploy commands are run and their real output is recorded.

## Gaps

- G1: "SUP-1 rules" is not defined in the ticket.
- G2: the ticket does not say whether code may change or whether this is a proof run.
- G3: `redact.js` applies the secret rule to all five fields. `password`, `secret` and `credential` match anywhere, so "Reset a user password" becomes `Not Found`.
- G4: the hook guard matches protected paths only for edit-type tools. A Bash `sed -i` or redirect on a protected file is not caught.
- G5: the ticket does not say where AC-4 output is recorded.
- G6: the model name in the ticket (`claude-sonnet-4-6`) was not observed.
- G7: the demo lists Jira comments as evidence, but no criterion allows Jira writes.
- G8: the `github` MCP failed to connect (`Authorization header is badly formatted`), so step 8 may not be able to open a pull request.
- G9: the ticket's 53 and 11 test counts are claims. They are recorded as targets. A static count of test declarations in the tree gives 53 and 11, but that is not a test result.
- G10: the SUP-31 badge is not in the SUP-46 criteria.
- G11: steps 5 and 8 produce code and `CHANGELOG.md`, not only files in `docs/`.
- G12: the ticket does not cover duplicate endpoints, extra fields, Markdown characters, or line breaks in values.

## Checked in code (by the requirements-analyst; re-verified in step 7)

- The `Not Found` rule covers non-strings, null, empty and whitespace-only values, and secrets, in every field. A `method` or `path` can become `Not Found`, so a heading can read `## Not Found /invoices`.
- The empty list renders `No endpoints are defined.`
- `SyncError` covers an unreadable, oversized (over 1 MiB), empty, invalid-JSON or wrong-shape source. The CLI exits 1 on `SyncError` and 2 otherwise.
- Output is written atomically.
- History keeps 500 runs and falls back to memory.
- The audit log stores only `{time, event, tool}`.
- `.sdlc/` is gitignored, so the audit log is local evidence.

## Clarifying questions

Each has a recommended answer, applied as an assumption. All are open.

| # | Question | Recommended answer | Status |
| --- | --- | --- | --- |
| Q1 | Does "SUP-1 rules" mean the SUP-1 rules plus the SUP-31 refinements (source order, 500-run history)? | Yes. | open |
| Q2 | Is SUP-46 a proof run with no new feature, keeping the badge as a regression requirement? | Yes to both. | open |
| Q3 | Keep the keyword secret rule in all fields, despite false positives? | Keep it, and record the limit. | open |
| Q4 | Should the hook requirement cover only edit-type tools, or also Bash? | Edit-type only. Record the Bash gap and raise it at the design review. | open |
| Q5 | Where is AC-4 output recorded? | `docs/verification-report.md`, with raw files in `docs/verification/codemie-<timestamp>/`. | open |
| Q6 | Which model name goes in the evidence? | Only the one observed. Otherwise "not observed". | open |
| Q7 | May the agents post one Jira comment per approved gate? | Yes, but no Jira writes until the person says so. | open |
| Q8 | If the `github` MCP still fails at step 8, may we write `pull-request.md` and `CHANGELOG.md` without opening the pull request? | Yes. | open |
