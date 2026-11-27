---
applyTo: "docs/sdlc-status.md,docs/requirements.md,docs/architecture.md,docs/design-review.md,docs/impl-plan.md,docs/review-report.md,docs/verification-report.md,docs/pull-request.md"
---
- One artefact per SDLC step, in this order: requirements, architecture, design review, implementation plan, implementation, review, verification, pull request.
- Do not start a step until the previous gate in `docs/sdlc-status.md` is `approved`.
- Reviews cover seven areas: Correctness, Security, Error Handling, Test Coverage, Code Clarity, DRY, Dependency Safety. Each finding has a severity, a file and a recommendation.
- Verification quotes real command output and the observed pass/fail counts.
