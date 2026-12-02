---
name: jira-intake
description: Read a Jira story and its comments, find gaps, and ask clarifying questions before requirements are written. Use in step 1.
---
# Jira intake

1. Call `atlassian/getAccessibleAtlassianResources` once for the `cloudId`, then `getJiraIssue` for the ticket and `searchJiraIssuesUsingJql` (`parent = <KEY>`) for its sub-tasks.
2. If the description links a Confluence page, read it with `getConfluenceContent`. If Confluence is not enabled on the site, record that as a limitation.
3. Look for gaps in: field list, behaviour for missing values, empty lists, secrets, error handling, output location, and scope.
4. Ask all questions in one batch with a recommended answer for each. Wait for the person.
5. Record each answer as a numbered decision in `docs/requirements.md`.
