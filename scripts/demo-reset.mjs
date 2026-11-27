// Prepares the repository for a live demo: archives the per-step SDLC documents so the agents
// regenerate them, and resets the human gates. Use --restore to put everything back.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'docs');
const archive = path.join(docs, 'previous-run');
const STEP_DOCS = ['analysis', 'requirements', 'architecture', 'design-review', 'impl-plan', 'review-report', 'verification-report', 'pull-request', 'sdlc-status'].map((n) => `${n}.md`);

const STEPS = [
  [1, 'Requirements', 'requirements-analyst', '`docs/analysis.md`, `docs/requirements.md`', 'SUP-11'],
  [2, 'Architecture', 'architect', '`docs/architecture.md`', 'SUP-12'],
  [3, 'Design review', 'design-reviewer', '`docs/design-review.md`', 'SUP-13'],
  [4, 'Implementation plan', 'planner', '`docs/impl-plan.md`', 'SUP-14'],
  [5, 'Implementation', 'implementer', 'code, tests, features, e2e', 'SUP-15, SUP-16, SUP-20'],
  [6, 'Review', 'code-reviewer', '`docs/review-report.md`', 'SUP-17'],
  [7, 'Verify', 'verifier', '`docs/verification-report.md`', 'SUP-21, SUP-19, SUP-22'],
  [8, 'Pull request', 'pr-author', '`docs/pull-request.md`, `CHANGELOG.md`', 'SUP-23'],
];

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
