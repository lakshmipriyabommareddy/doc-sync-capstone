---
name: sdlc-pipeline
description: The 8-step agentic SDLC for the Documentation Sync project, with the artefact, specialist agent and human gate for each step. Use when running or resuming the SDLC.
---
# SDLC pipeline

| Step | Specialist agent | Output | Gate question |
| --- | --- | --- | --- |
| 1 Requirements | `requirements-analyst` | `docs/analysis.md`, `docs/requirements.md` | Are the requirements and answers correct? |
| 2 Architecture | `architect` | `docs/architecture.md` (plus `hld.md`, `lld.md`, `wireframes.md`) | Is the design acceptable? |
| 3 Design review | `design-reviewer` | `docs/design-review.md`, amended `docs/architecture.md` | Do you accept the decisions? |
| 4 Implementation plan | `planner` | `docs/impl-plan.md` | Is the order and scope right? |
| 5 Implementation | `implementer`, `test-automation` | code, tests, features, e2e | Approve each task's diff |
| 6 Review | `code-reviewer` | `docs/review-report.md` | Which findings must be fixed? |
| 7 Verify | `verifier`, `deployer` | `docs/verification-report.md`, `dist/` | Is the evidence sufficient? |
| 8 Pull request | `pr-author` | `docs/pull-request.md`, `CHANGELOG.md` | Open the pull request? |

Rules
1. Resume at the first step whose status in `docs/sdlc-status.md` is not `approved`.
2. After each step: show the artefact, ask for approval, and record the approver's name and date only when the person gives them.
3. After approval, comment on the Jira ticket (`atlassian/*`) with the step outcome and transition the matching sub-task.
4. A failed command or an unavailable MCP server is reported, never hidden.
