---
description: Run the agentic SDLC for a Jira ticket, with a human gate after every step
argument-hint: [ticket, default SUP-46]
---
Run the Automated Documentation Sync SDLC for the Jira ticket `$ARGUMENTS` (use SUP-46 if no ticket is given).

1. Read `docs/sdlc-status.md` and resume at the first step that is not `approved`.
2. Read the ticket and its sub-tasks with the Atlassian MCP tools. If the Atlassian MCP is not signed in, say so and ask me to sign in with `/mcp`.
3. Follow the `sdlc-pipeline` skill from step 1 (requirements) to step 8 (pull request). Delegate each step to its subagent: requirements-analyst, architect, design-reviewer, planner, implementer (with test-automation), code-reviewer, verifier (with deployer), pr-author.
4. After each step, stop, show the artefact and wait for my approval. Do not approve on my behalf.
5. Show real command output for `npm test`, `npm run test:e2e`, `npm run build` and `npm run deploy:local`. Report anything that fails.
