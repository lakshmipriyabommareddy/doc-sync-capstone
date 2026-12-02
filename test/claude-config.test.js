import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('Claude settings register the three hook events and point at the Claude handler', () => {
  const settings = JSON.parse(read('.claude/settings.json'));
  for (const event of ['SessionStart', 'PreToolUse', 'PostToolUse']) {
    const commands = settings.hooks[event].flatMap((group) => group.hooks.map((h) => h.command));
    assert.ok(commands.some((c) => c.endsWith(`claude-hook.mjs ${event}`)), `${event} hook is missing`);
  }
  assert.ok(fs.existsSync(path.join(root, 'scripts/hooks/claude-hook.mjs')));
});

test('Claude project memory imports the shared instructions', () => {
  const memory = read('CLAUDE.md');
  for (const file of ['.github/copilot-instructions.md', '.github/instructions/javascript.instructions.md', '.github/instructions/docs.instructions.md']) {
    assert.ok(memory.includes(`@${file}`), `missing import of ${file}`);
    assert.ok(fs.existsSync(path.join(root, file)), `${file} does not exist`);
  }
});

test('the 11 agents and 5 skills are generated and current', () => {
  const check = spawnSync(process.execPath, [path.join(root, 'scripts/sync-claude.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  assert.equal(fs.readdirSync(path.join(root, '.claude/agents')).filter((f) => f.endsWith('.md')).length, 11);
  assert.equal(fs.readdirSync(path.join(root, '.claude/skills')).length, 5);
});

test('generated agents have the frontmatter Claude Code needs', () => {
  for (const file of fs.readdirSync(path.join(root, '.claude/agents'))) {
    const text = read(`.claude/agents/${file}`);
    assert.match(text, /^---\nname: [a-z-]+\ndescription: ".+"\n/, file);
    assert.doesNotMatch(text, /github\/\*|atlassian\/\*/, file);
  }
});

test('slash commands take the ticket or step as an argument', () => {
  assert.match(read('.claude/commands/run-sdlc.md'), /\$ARGUMENTS/);
  assert.match(read('.claude/commands/approve-step.md'), /\$ARGUMENTS/);
});

test('project MCP config reads the GitHub token from the environment, not from the file', () => {
  const mcp = JSON.parse(read('.mcp.json'));
  assert.equal(mcp.mcpServers.github.headers.Authorization, 'Bearer ${GITHUB_PAT}');
  assert.doesNotMatch(read('.mcp.json'), /ghp_|github_pat_/);
});
