# SDLC status and human gates

Approvals are recorded by the person, never by an agent. Status values: `pending`, `awaiting approval`, `approved`, `changes requested`.

| # | Step | Agent | Artefact | Jira | Status | Approver | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Requirements | `requirements-analyst` | `docs/analysis.md`, `docs/requirements.md` | SUP-1 | awaiting approval | | |
| 2 | Architecture | `architect` | `docs/architecture.md` | SUP-1 | awaiting approval | | |
| 3 | Design review | `design-reviewer` | `docs/design-review.md` | SUP-1 | awaiting approval | | |
| 4 | Implementation plan | `planner` | `docs/impl-plan.md` | SUP-1 | awaiting approval | | |
| 5 | Implementation | `implementer` | `src/`, `web/`, `db/`, `test/`, `e2e/`, `features/`, `scripts/` | SUP-2 to SUP-8 | awaiting approval | | |
| 6 | Review | `code-reviewer` | `docs/review-report.md` | SUP-1 | awaiting approval | | |
| 7 | Verify | `verifier` | `docs/verification-report.md` | SUP-1 | awaiting approval | | |
| 8 | Pull request | `pr-author` | `docs/pull-request.md`, `CHANGELOG.md` | SUP-1 | awaiting approval | | |

To approve a step, tell the orchestrator "approve step N" together with your name; it then fills in the last two columns.
