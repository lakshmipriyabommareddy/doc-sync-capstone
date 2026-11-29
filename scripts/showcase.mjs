// Builds docs/cursor-showcase.md: every agent, command, rule, skill and MCP server in the project,
// the SDLC gates, and fresh test results, so the whole setup can be shown from one file in Cursor.
// Usage: npm run showcase            unit tests
//        npm run showcase -- --full  unit tests, Playwright, build and local deploy
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const full = process.argv.includes('--full');
const cell = (text) => String(text ?? '').replace(/\|/g, '/').replace(/\r?\n/g, ' ').trim();
const list = (dir, filter) => (fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter(filter).sort() : []);
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function frontmatter(text) {
  const match = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  for (const line of match[1].split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^"|"$/g, '');
  }
  return { meta, body: match[2] };
}

function npm(args) {
  const cli = process.env.npm_execpath;
  const options = { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_NO_WARNINGS: '1' } };
  const result = cli
    ? spawnSync(process.execPath, [cli, ...args], options)
    : spawnSync('npm', args, { ...options, shell: process.platform === 'win32' });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

const out = [];
const now = new Date();
out.push(
  '# Cursor showcase: agents, commands, rules, skills, MCP and results',
  '',
  `Generated: ${now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' })} (IST) on ${os.platform()}, Node.js ${process.version}. Re-create it with \`npm run showcase -- --full\`.`,
  '',
  '## 1. Subagents (`.cursor/agents/`)',
  '',
  'In Cursor: Agent chat, mention a role by name or let `/run-sdlc` call them. Generated from `.github/agents/` with `npm run sync:cursor`.',
  '',
  '| Step | Subagent | Read only | What it does |',
  '| --- | --- | --- | --- |',
);
const stepOf = { 'requirements-analyst': '1', architect: '2', 'design-reviewer': '3', planner: '4', implementer: '5', 'test-automation': '5', 'code-reviewer': '6', verifier: '7', deployer: '7', 'pr-author': '8', 'sdlc-orchestrator': 'all' };
const order = ['requirements-analyst', 'architect', 'design-reviewer', 'planner', 'implementer', 'test-automation', 'code-reviewer', 'verifier', 'deployer', 'pr-author', 'sdlc-orchestrator'];
const agents = list('.cursor/agents', (f) => f.endsWith('.md')).sort((a, b) => order.indexOf(a.replace('.md', '')) - order.indexOf(b.replace('.md', '')));
for (const file of agents) {
  const { meta } = frontmatter(read(`.cursor/agents/${file}`));
  out.push(`| ${stepOf[meta.name] ?? ''} | \`${cell(meta.name)}\` | ${meta.readonly === 'true' ? 'yes' : 'no'} | ${cell(meta.description)} |`);
}

out.push('', '## 2. Commands / prompts', '', '| Where | Name | Purpose |', '| --- | --- | --- |');
for (const file of list('.cursor/commands', (f) => f.endsWith('.md'))) {
  const { body } = frontmatter(read(`.cursor/commands/${file}`));
  out.push(`| Cursor: type \`/${file.replace('.md', '')}\` in Agent chat | \`.cursor/commands/${file}\` | ${cell(body.split('\n').find((l) => l.trim()))} |`);
}
for (const file of list('.github/prompts', (f) => f.endsWith('.prompt.md'))) {
  const { meta, body } = frontmatter(read(`.github/prompts/${file}`));
  out.push(`| Copilot: \`/${file.replace('.prompt.md', '')}\` | \`.github/prompts/${file}\` | ${cell(meta.description ?? body.split('\n').find((l) => l.trim()))} |`);
}

out.push('', '## 3. Rules (`.cursor/rules/`)', '', 'In Cursor: Settings, Rules.', '', '| Rule | Always on | Description |', '| --- | --- | --- |');
for (const file of list('.cursor/rules', (f) => f.endsWith('.mdc'))) {
  const { meta } = frontmatter(read(`.cursor/rules/${file}`));
  out.push(`| \`${file}\` | ${meta.alwaysApply === 'true' ? 'yes' : 'no'} | ${cell(meta.description ?? meta.globs)} |`);
}

out.push('', '## 4. Skills (`.github/skills/`)', '', 'The always-on rule tells Cursor to read the relevant skill before a step.', '', '| Skill | Used for |', '| --- | --- |');
for (const dir of list('.github/skills', (f) => fs.statSync(path.join(root, '.github/skills', f)).isDirectory())) {
  const file = `.github/skills/${dir}/SKILL.md`;
  if (!fs.existsSync(path.join(root, file))) continue;
  const { meta } = frontmatter(read(file));
  out.push(`| \`${cell(meta.name ?? dir)}\` | ${cell(meta.description)} |`);
}

out.push('', '## 5. MCP servers (`.cursor/mcp.json`)', '', 'In Cursor: Settings, Tools and MCP.', '', '| Server | URL | Sign-in |', '| --- | --- | --- |');
const mcp = JSON.parse(read('.cursor/mcp.json'));
for (const [name, server] of Object.entries(mcp.mcpServers)) {
  const signIn = server.headers ? 'token in environment variable `GITHUB_PAT` (never stored in the file)' : 'browser sign-in on first use';
  out.push(`| \`${name}\` | ${server.url} | ${signIn} |`);
}

const livePath = path.join(root, 'docs', 'verification', 'mcp-live-results.json');
if (fs.existsSync(livePath)) {
  const live = JSON.parse(fs.readFileSync(livePath, 'utf8'));
  out.push('', `### Live MCP results (${cell(live.date)}, ${cell(live.where)})`, '', '| Server | Operation | Result | Evidence |', '| --- | --- | --- | --- |');
  for (const r of live.results) out.push(`| ${cell(r.server)} | ${cell(r.operation)} | ${cell(r.result)} | ${cell(r.evidence)} |`);
}

out.push('', '## 6. SDLC gates (`docs/sdlc-status.md`)', '');
out.push(...read('docs/sdlc-status.md').split('\n').filter((l) => l.startsWith('|')));

out.push('', '## 7. Test and build results', '', '| Check | Result |', '| --- | --- |');
const logs = [];
const unit = npm(['test']);
out.push(`| Unit and integration tests | ${unit.ok ? 'PASS' : 'FAIL'}: ${/# pass (\d+)/.exec(unit.output)?.[1] ?? '?'} pass, ${/# fail (\d+)/.exec(unit.output)?.[1] ?? '?'} fail |`);
logs.push(['npm test', unit.output]);
if (full) {
  const e2e = npm(['run', 'test:e2e']);
  out.push(`| Playwright browser tests | ${e2e.ok ? 'PASS' : 'FAIL'}: ${/(\d+) passed/.exec(e2e.output)?.[1] ?? '0'} passed, ${/(\d+) failed/.exec(e2e.output)?.[1] ?? '0'} failed |`);
  logs.push(['npm run test:e2e', e2e.output]);
  const build = npm(['run', 'build']);
  out.push(`| Build and package | ${build.ok ? 'PASS' : 'FAIL'}: ${/artefact: (\S+)/.exec(build.output)?.[1] ?? '?'}, sha256 ${/sha256: (\w+)/.exec(build.output)?.[1] ?? '?'} |`);
  logs.push(['npm run build', build.output]);
  const deploy = npm(['run', 'deploy:local']);
  out.push(`| Local deploy | ${deploy.ok ? 'PASS' : 'FAIL'}: ${/Health check ok: (\S+)/.exec(deploy.output)?.[1] ?? 'no health check'} |`);
  logs.push(['npm run deploy:local', deploy.output]);
  npm(['run', 'stop:local']);
} else {
  out.push('| Playwright, build, local deploy | not run (use `-- --full`) |');
}

out.push('', '## 8. What to show in Cursor', '', '1. Open the folder `agentic-sdlc-doc-sync` in Cursor and open this file.', '2. Settings, Rules: `sdlc.mdc` is on. Settings, Tools and MCP: enable `atlassian` and sign in.', '3. Agent chat: type `/` and pick `run-sdlc`, then enter `SUP-31`.', '4. After each step read the artefact, then type `/approve-step N <your name>`; show `docs/sdlc-status.md` and the Jira sub-task comment.', '', '## 9. Command output', '');
for (const [title, text] of logs) out.push(`### ${title}`, '', '```', text.trim().split('\n').slice(-14).join('\n'), '```', '');

fs.writeFileSync(path.join(root, 'docs', 'cursor-showcase.md'), out.join('\n'));
process.stdout.write(`Wrote docs/cursor-showcase.md (${agents.length} subagents)\n`);
