// Prepares the repository for a live demo: archives the per-step SDLC documents so the agents
// regenerate them, and resets the human gates. Use --restore to put everything back.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'docs');
const archive = path.join(docs, 'previous-run');
const STEP_DOCS = ['analysis', 'requirements', 'architecture', 'design-review', 'impl-plan', 'review-report', 'verification-report', 'pull-request', 'sdlc-status'].map((n) => `${n}.md`);

const TICKETS = {
  'SUP-1': ['SUP-1', 'SUP-26', 'SUP-26', 'SUP-1', 'SUP-2 to SUP-6, SUP-8', 'SUP-27', 'SUP-7, SUP-8', 'SUP-29'],
  'SUP-31': ['SUP-32', 'SUP-33', 'SUP-34', 'SUP-35', 'SUP-36, SUP-37, SUP-41', 'SUP-38', 'SUP-42, SUP-40, SUP-43', 'SUP-44'],
};
const ticketArg = process.argv.find((a) => a.startsWith('--ticket='))?.slice('--ticket='.length) ?? 'SUP-1';
const jira = TICKETS[ticketArg];
if (!jira) {
  process.stderr.write(`Unknown ticket ${ticketArg}. Use --ticket=SUP-1 (Copilot) or --ticket=SUP-31 (Cursor).\n`);
  process.exit(1);
}
const STEPS = [
  [1, 'Requirements', 'requirements-analyst', '`docs/analysis.md`, `docs/requirements.md`'],
  [2, 'Architecture', 'architect', '`docs/architecture.md`'],
  [3, 'Design review', 'design-reviewer', '`docs/design-review.md`'],
  [4, 'Implementation plan', 'planner', '`docs/impl-plan.md`'],
  [5, 'Implementation', 'implementer', 'code, tests, features, e2e'],
  [6, 'Review', 'code-reviewer', '`docs/review-report.md`'],
  [7, 'Verify', 'verifier', '`docs/verification-report.md`'],
  [8, 'Pull request', 'pr-author', '`docs/pull-request.md`, `CHANGELOG.md`'],
].map((step, index) => [...step, jira[index]]);

function freshStatus() {
  const rows = STEPS.map(([n, step, agent, artefact, jira]) => `| ${n} | ${step} | \`${agent}\` | ${artefact} | ${jira} | pending | | |`);
  return [
    '# SDLC status and human gates',
    '',
    'Approvals are recorded by the person, never by an agent. Status values: `pending`, `awaiting approval`, `approved`, `changes requested`.',
    '',
    '| # | Step | Agent | Artefact | Jira | Status | Approver | Date |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    'To approve a step, tell the orchestrator "approve step N" together with your name; it then fills in the last two columns.',
    '',
  ].join('\n');
}

if (process.argv.includes('--restore')) {
  if (!fs.existsSync(archive)) {
    process.stdout.write('Nothing to restore.\n');
    process.exit(0);
  }
  for (const file of fs.readdirSync(archive)) fs.renameSync(path.join(archive, file), path.join(docs, file));
  fs.rmdirSync(archive);
  process.stdout.write('Restored the previous run.\n');
} else {
  if (fs.existsSync(archive)) {
    process.stderr.write('docs/previous-run already exists. Run "npm run demo:restore" first.\n');
    process.exit(1);
  }
  fs.mkdirSync(archive);
  for (const file of STEP_DOCS) {
    if (fs.existsSync(path.join(docs, file))) fs.renameSync(path.join(docs, file), path.join(archive, file));
  }
  fs.writeFileSync(path.join(docs, 'sdlc-status.md'), freshStatus());
  process.stdout.write('Demo reset: step documents archived to docs/previous-run/, all gates pending.\n');
}
