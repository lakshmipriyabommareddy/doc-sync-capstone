---
applyTo: "docs/**/*.md,README.md,CHANGELOG.md"
---
- Write short, factual Markdown. No placeholder text (`TODO`, `TBD`, `FIXME`).
- `docs/API.md` is generated. Never edit it by hand; run `npm run sync`.
- Requirements use IDs (`FR-n`, `NFR-n`); design-review findings use `D-n`; tasks use `T-n`. Reference them from tests and the PR.
- Test counts and results come from a command you ran in this session, never from memory.
