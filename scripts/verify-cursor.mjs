// Checks the Cursor setup and writes a timestamped report to docs/verification/.
// Usage: npm run verify:cursor            fast checks and unit tests
//        npm run verify:cursor -- --e2e   also runs the Playwright browser tests
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runE2e = process.argv.includes('--e2e');
const results = [];
const add = (area, check, status, detail = '') =>
  results.push({ area, check, status, detail: String(detail).replace(/\|/g, '/').replace(/\r?\n/g, ' ') });
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));

function npm(args) {
  const cli = process.env.npm_execpath;
  const options = { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_NO_WARNINGS: '1' } };
  const result = cli
    ? spawnSync(process.execPath, [cli, ...args], options)
    : spawnSync('npm', args, { ...options, shell: process.platform === 'win32' });
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

const [major, minor] = process.versions.node.split('.').map(Number);
add('Environment', `Node.js ${process.version} (needs 22.5 or newer)`, major > 22 || (major === 22 && minor >= 5) ? 'PASS' : 'FAIL');

for (const file of [
  '.cursor/mcp.json',
  '.cursor/rules/sdlc.mdc',
  '.cursor/rules/javascript.mdc',
  '.cursor/commands/run-sdlc.md',
  '.cursor/commands/approve-step.md',
  'docs/demo-cursor.md',
  'scripts/demo-reset.mjs',
]) {
  add('Files', file, exists(file) ? 'PASS' : 'FAIL', exists(file) ? '' : 'missing');
}

const cursorAgents = exists('.cursor/agents')
  ? fs.readdirSync(path.join(root, '.cursor', 'agents')).filter((f) => f.endsWith('.md')).sort()
  : [];
const copilotAgents = fs
  .readdirSync(path.join(root, '.github', 'agents'))
  .filter((f) => f.endsWith('.agent.md'))
  .map((f) => f.replace('.agent.md', '.md'))
  .sort();
const missingAgents = copilotAgents.filter((f) => !cursorAgents.includes(f));
add(
  'Subagents',
  `${cursorAgents.length} Cursor subagents (same set as Copilot)`,
  cursorAgents.length === copilotAgents.length && missingAgents.length === 0 ? 'PASS' : 'FAIL',
  missingAgents.length ? `missing: ${missingAgents.join(', ')}` : '',
);

try {
  const raw = read('.cursor/mcp.json');
  const mcp = JSON.parse(raw);
  const servers = Object.keys(mcp.mcpServers ?? {});
  add('MCP config', `Servers defined: ${servers.join(', ')}`, servers.includes('atlassian') && servers.includes('github') ? 'PASS' : 'FAIL');
  add(
    'MCP config',
    'Atlassian URL is https://mcp.atlassian.com/v2/mcp',
    mcp.mcpServers?.atlassian?.url === 'https://mcp.atlassian.com/v2/mcp' ? 'PASS' : 'FAIL',
  );
  add('MCP config', 'No literal GitHub token in mcp.json', /ghp_|github_pat_/.test(raw) ? 'FAIL' : 'PASS', 'token is read from GITHUB_PAT');
} catch (error) {
  add('MCP config', '.cursor/mcp.json is valid JSON', 'FAIL', error.message);
}

for (const [name, url] of [
  ['atlassian', 'https://mcp.atlassian.com/v2/mcp'],
  ['github', 'https://api.githubcopilot.com/mcp/'],
]) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    add('MCP reachability', `${name} endpoint answers`, 'PASS', `HTTP ${response.status} (401 or 403 is normal before sign-in)`);
  } catch (error) {
    add('MCP reachability', `${name} endpoint answers`, 'WARN', error.cause?.code ?? error.message);
  }
}

add(
  'Commands',
  'run-sdlc defaults to SUP-31',
  read('.cursor/commands/run-sdlc.md').includes('SUP-31') ? 'PASS' : 'FAIL',
);
add(
  'Commands',
  'demo:reset:cursor maps to SUP-31 sub-tasks',
  read('scripts/demo-reset.mjs').includes("'SUP-31'") ? 'PASS' : 'FAIL',
);
add(
  'Demo script',
  'docs/demo-cursor.md is for SUP-31',
  read('docs/demo-cursor.md').includes('SUP-31') ? 'PASS' : 'FAIL',
);

const unit = npm(['test']);
const unitPass = /# pass (\d+)/.exec(unit.output)?.[1] ?? '0';
const unitFail = /# fail (\d+)/.exec(unit.output)?.[1] ?? '?';
add('Tests', `Unit and integration tests: ${unitPass} pass, ${unitFail} fail`, unit.status === 0 && unitFail === '0' ? 'PASS' : 'FAIL');

let e2eOutput = '';
if (runE2e) {
  const e2e = npm(['run', 'test:e2e']);
  e2eOutput = e2e.output;
  const passed = /(\d+) passed/.exec(e2e.output)?.[1] ?? '0';
  const failed = /(\d+) failed/.exec(e2e.output)?.[1] ?? '0';
  add('Tests', `Browser tests (Playwright): ${passed} passed, ${failed} failed`, e2e.status === 0 ? 'PASS' : 'FAIL');
} else {
  add('Tests', 'Browser tests (Playwright)', 'SKIPPED', 'run with -- --e2e');
}

const counted = results.filter((r) => r.status !== 'SKIPPED');
const failures = counted.filter((r) => r.status === 'FAIL').length;
const warnings = counted.filter((r) => r.status === 'WARN').length;
const verdict = failures === 0 ? (warnings === 0 ? 'PASS' : 'PASS WITH WARNINGS') : 'FAIL';

const now = new Date();
const stamp = now.toISOString().replace(/[:.]/g, '-');
const local = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' });
const lines = [
  '# Cursor setup verification report',
  '',
  `Run at: ${local} (IST) / ${now.toISOString()}`,
  `Machine: ${os.platform()} ${os.release()}, Node.js ${process.version}`,
  `Automated verdict: **${verdict}** (${counted.length - failures - warnings} pass, ${warnings} warn, ${failures} fail)`,
  '',
  '## Automated checks',
  '',
  '| Area | Check | Status | Detail |',
  '| --- | --- | --- | --- |',
  ...results.map((r) => `| ${r.area} | ${r.check} | ${r.status} | ${r.detail} |`),
  '',
  '## Manual checks in Cursor',
  '',
  'Fill in the Result column in the Cursor app and keep this file with the run.',
  '',
  '| # | Check | Expected | Result | Notes |',
  '| --- | --- | --- | --- | --- |',
  '| 1 | Help, About | Shows "Cursor" and a version number | | |',
  '| 2 | Settings, Rules | sdlc.mdc listed and always on | | |',
  '| 3 | Settings, Tools & MCP, atlassian | Connected after browser sign-in; tools listed | | |',
  '| 4 | Settings, Tools & MCP, github | Off (no remote) or connected | | |',
  '| 5 | Agent chat, type "/" | run-sdlc and approve-step appear | | |',
  '| 6 | Agent chat, subagents | 11 subagents available | | |',
  '| 7 | Read test | "Using the Atlassian MCP, get SUP-31 and list its sub-tasks." lists SUP-32 to SUP-45 | | |',
  '| 8 | Full run | `/run-sdlc SUP-31` creates docs/requirements.md and asks for approval | | |',
  '| 9 | Approval | `/approve-step 1 <name>` records the approval in docs/sdlc-status.md | | |',
  '',
  '## Test output (last lines)',
  '',
  '```',
  unit.output.trim().split('\n').slice(-12).join('\n'),
  e2eOutput ? e2eOutput.trim().split('\n').slice(-12).join('\n') : '(browser tests not run)',
  '```',
  '',
];

const dir = path.join(root, 'docs', 'verification');
fs.mkdirSync(dir, { recursive: true });
const target = path.join(dir, `cursor-${stamp}.md`);
fs.writeFileSync(target, lines.join('\n'));

for (const r of results) process.stdout.write(`[${r.status}] ${r.area}: ${r.check}${r.detail ? ` (${r.detail})` : ''}\n`);
process.stdout.write(`\nVerdict: ${verdict}\nReport: docs/verification/${path.basename(target)}\n`);
process.exitCode = failures === 0 ? 0 : 1;
