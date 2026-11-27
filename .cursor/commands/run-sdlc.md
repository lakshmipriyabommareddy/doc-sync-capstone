Run the Automated Documentation Sync SDLC for the Jira ticket I give you after this command (default: SUP-31).

1. Read the ticket and its sub-tasks with the Atlassian MCP tools.
2. Read `docs/sdlc-status.md` and resume at the first step that is not approved.
3. For each step, run the matching subagent from `.cursor/agents/`: requirements-analyst, architect, design-reviewer, planner, implementer (with test-automation), code-reviewer, verifier (with deployer), pr-author.
4. After each step stop and wait for my approval. Then update `docs/sdlc-status.md` with my name and the date, comment on the matching Jira sub-task, and move to the next step.
5. Show real command output for tests, build and deployment. Report anything that fails or that an MCP server could not do.
