# Project instructions: Automated Documentation Sync

This repository generates `docs/API.md` from `sources/billing-api.json` and serves a local web console.
It is built through an agentic SDLC. Everything runs on Node.js 22.5+ with the standard library; there is no Python and no orchestrator script.

## Rules for every agent

1. The SDLC is driven by the custom agents in `.github/agents/`, the skills in `.github/skills/` and MCP tools (`atlassian/*`, `github/*`). Start with the `run-sdlc` prompt or the `sdlc-orchestrator` agent.
2. Each step ends with a human gate. Stop, show the artefact, and ask the person to approve. Record the approval, the approver name and the date in `docs/sdlc-status.md` only after the person says so. Never approve on a person's behalf.
3. Read the Jira story and its comments through `atlassian/*` before working. Ask clarifying questions, one batch at a time, and wait for the answers.
4. Never print, store or commit a secret. Source values that look like credentials are shown as `Not Found`.
5. Missing or empty endpoint fields are written as `Not Found`. An empty endpoint list produces `No endpoints are defined.`
6. Do not edit `.github/hooks/` or `scripts/hooks/` during a pipeline run.
7. Say plainly what could not be done (a missing tool, a failed command, a permission problem). Do not fake results.

## Commands

| Task | Command |
| --- | --- |
| Generate the document | `npm run sync` |
| Unit and integration tests | `npm test` |
| Browser tests | `npm run test:e2e` |
| Build the artefact | `npm run build` |
| Deploy locally | `npm run deploy:local` (stop with `npm run stop:local`) |
