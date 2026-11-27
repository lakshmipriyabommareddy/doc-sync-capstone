---
description: Run the agentic SDLC for a Jira story, with a human gate after every step
agent: sdlc-orchestrator
---
Run the Automated Documentation Sync SDLC for the Jira ticket `${input:ticket:SUP-10}`.

1. Read the ticket and its sub-tasks with the Atlassian MCP tools.
2. Follow the `sdlc-pipeline` skill from step 1 (requirements) to step 8 (pull request).
3. Stop after each step and wait for my approval before continuing.
4. Post a Jira comment with the outcome of each step and move the sub-task when I approve.
