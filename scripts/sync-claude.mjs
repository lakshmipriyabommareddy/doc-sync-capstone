// Generates the Claude Code project files from the Copilot sources, so Copilot, Cursor and Claude Code share one set of
// role and skill definitions. Writes .claude/agents/*.md and .claude/skills/<name>/SKILL.md.
// Usage: node scripts/sync-claude.mjs [--check]   (--check exits 1 when the generated files are out of date)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const READ_ONLY = new Set(['design-reviewer', 'code-reviewer', 'verifier']);
const TOOL_MAP = {
  read: ['Read'],
  search: ['Grep', 'Glob'],
  edit: ['Edit', 'Write', 'MultiEdit'],
  execute: ['Bash'],
  agent: ['Task'],
};
const outputs = new Map();
const toLf = (text) => text.replace(/\r\n?/g, '\n');

function frontmatter(text, file) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`Unexpected format: ${file}`);
  const fields = Object.fromEntries(
    match[1].split('\n').map((line) => {
      const index = line.indexOf(':');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
  );
  return { fields, body: match[2] };
}

function agentFile(file, text) {
  const { fields, body } = frontmatter(text, file);
  const name = fields.name;
  const usesMcp = (fields.tools ?? '').includes('atlassian/*') || (fields.tools ?? '').includes('github/*');
  const tools = [...new Set(
    (fields.tools ?? '').replace(/[[\]']/g, '').split(',').map((t) => t.trim())
      .filter((t) => TOOL_MAP[t]).flatMap((t) => TOOL_MAP[t]),
  )];
  const header = [`name: ${name}`, `description: ${fields.description}`];
  if (!usesMcp) header.push(`tools: ${tools.join(', ')}`);
  const cleaned = body
    .replaceAll('`atlassian/*`', 'the Atlassian MCP tools')
    .replaceAll('`github/*`', 'the GitHub MCP tools')
    .replaceAll('atlassian/*', 'the Atlassian MCP tools')
    .replaceAll('github/*', 'the GitHub MCP tools')
    .replaceAll('.github/skills/', '.claude/skills/');
  const note = READ_ONLY.has(name)
    ? '\n\nThis agent may write its own report file. It must not edit source code, hooks or settings.\n'
    : '';
  outputs.set(path.join('.claude', 'agents', `${name}.md`), `---\n${header.join('\n')}\n---\n${cleaned}${note}`);
}

const agentSource = path.join(root, '.github', 'agents');
for (const file of fs.readdirSync(agentSource).filter((f) => f.endsWith('.agent.md')).sort()) {
  agentFile(file, toLf(fs.readFileSync(path.join(agentSource, file), 'utf8')));
}

const skillSource = path.join(root, '.github', 'skills');
for (const skill of fs.readdirSync(skillSource, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const text = toLf(fs.readFileSync(path.join(skillSource, skill, 'SKILL.md'), 'utf8'));
  const { fields } = frontmatter(text, `${skill}/SKILL.md`);
  if (!fields.name || !fields.description) throw new Error(`Skill ${skill} needs name and description`);
  outputs.set(path.join('.claude', 'skills', skill, 'SKILL.md'), text);
}

let stale = [];
for (const [rel, content] of outputs) {
  const full = path.join(root, rel);
  const current = fs.existsSync(full) ? toLf(fs.readFileSync(full, 'utf8')) : null;
  if (checkOnly) {
    if (current !== content) stale.push(rel);
    continue;
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, toLf(content));
}

if (checkOnly) {
  if (stale.length > 0) {
    process.stderr.write(`Out of date (run npm run sync:claude):\n${stale.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(`Claude files are up to date (${outputs.size} files)\n`);
} else {
  process.stdout.write(`wrote ${outputs.size} Claude files\n`);
}
