# SDLC status and human gates

Approvals are recorded by the person, never by an agent. Status values: `pending`, `awaiting approval`, `approved`, `changes requested`.

| # | Step | Agent | Artefact | Jira | Status | Approver | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Requirements | `requirements-analyst` | `docs/analysis.md`, `docs/requirements.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 2 | Architecture | `architect` | `docs/architecture.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 3 | Design review | `design-reviewer` | `docs/design-review.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 4 | Implementation plan | `planner` | `docs/impl-plan.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 5 | Implementation | `implementer` | code, tests, features, e2e | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 6 | Review | `code-reviewer` | `docs/review-report.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 7 | Verify | `verifier` | `docs/verification-report.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |
| 8 | Pull request | `pr-author` | `docs/pull-request.md`, `CHANGELOG.md` | SUP-46 | approved | Bomma Reddy Lakshmi Priya | 2026-12-02 |

To approve a step, tell the orchestrator "approve step N" together with your name; it then fills in the last two columns.
