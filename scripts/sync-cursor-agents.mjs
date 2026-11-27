// Generates .cursor/agents/*.md from .github/agents/*.agent.md so Copilot and Cursor use one set of role definitions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, '.github', 'agents');
const target = path.join(root, '.cursor', 'agents');
const READ_ONLY = new Set(['design-reviewer', 'code-reviewer', 'verifier']);

fs.mkdirSync(target, { recursive: true });
for (const file of fs.readdirSync(source).filter((f) => f.endsWith('.agent.md'))) {
  const text = fs.readFileSync(path.join(source, file), 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`Unexpected format: ${file}`);
  const field = (name) => match[1].split('\n').find((l) => l.startsWith(`${name}:`))?.slice(name.length + 1).trim();
  const name = field('name');
  const body = match[2]
    .replaceAll('`atlassian/*`', 'the Atlassian MCP tools')
    .replaceAll('`github/*`', 'the GitHub MCP tools')
    .replaceAll('atlassian/*', 'the Atlassian MCP tools')
    .replaceAll('github/*', 'the GitHub MCP tools');
  const front = [`name: ${name}`, `description: ${field('description')}`, `readonly: ${READ_ONLY.has(name)}`].join('\n');
  fs.writeFileSync(path.join(target, `${name}.md`), `---\n${front}\n---\n${body}`);
}
process.stdout.write(`wrote ${fs.readdirSync(target).length} Cursor agents\n`);
