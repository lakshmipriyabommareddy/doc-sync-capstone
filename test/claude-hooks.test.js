import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const hook = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../scripts/hooks/claude-hook.mjs');
const run = (event, input, cwd = process.cwd()) => {
  const result = spawnSync(process.execPath, [hook, event], { input, encoding: 'utf8', cwd });
  return JSON.parse(result.stdout);
};
const pre = (tool_name, tool_input) => run('PreToolUse', JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, tool_input }));
const decision = (output) => output.hookSpecificOutput?.permissionDecision;

test('ordinary tool calls are allowed', () => {
  assert.deepEqual(pre('Bash', { command: 'npm test' }), {});
  assert.deepEqual(pre('Edit', { file_path: 'docs/API.md', old_string: 'a', new_string: 'b' }), {});
});

test('credentials in tool input are denied with the Claude envelope', () => {
  const output = pre('Bash', { command: `echo ghp_${'a'.repeat(36)}` });
  assert.equal(output.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(decision(output), 'deny');
  assert.match(output.hookSpecificOutput.permissionDecisionReason, /credential/);
});

test('edits to hook and Claude settings files are denied, reads are allowed', () => {
  assert.equal(decision(pre('Edit', { file_path: '.claude/settings.json' })), 'deny');
  assert.equal(decision(pre('Write', { file_path: 'scripts/hooks/guards.mjs', content: '' })), 'deny');
  assert.equal(decision(pre('MultiEdit', { file_path: '.claude/settings.local.json', edits: [] })), 'deny');
  assert.deepEqual(pre('Read', { file_path: '.claude/settings.json' }), {});
});

test('force pushes are denied', () => {
  assert.equal(decision(pre('Bash', { command: 'git push --force origin main' })), 'deny');
  assert.deepEqual(pre('Bash', { command: 'git push -u origin cursor/x-5bf6' }), {});
});

test('malformed or empty input fails open', () => {
  assert.deepEqual(run('PreToolUse', 'not json'), {});
  assert.deepEqual(run('PreToolUse', ''), {});
});

test('SessionStart adds the gate status to the context', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-hook-'));
  const output = run('SessionStart', JSON.stringify({ hook_event_name: 'SessionStart', cwd: dir }), dir);
  assert.equal(output.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(output.hookSpecificOutput.additionalContext, /does not exist yet/);
});

test('PostToolUse appends an audit line in the project folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-audit-'));
  run('PostToolUse', JSON.stringify({ hook_event_name: 'PostToolUse', cwd: dir, tool_name: 'Bash' }), dir);
  const lines = fs.readFileSync(path.join(dir, '.sdlc', 'audit.log'), 'utf8').trim().split('\n');
  const entry = JSON.parse(lines.at(-1));
  assert.equal(entry.event, 'PostToolUse');
  assert.equal(entry.tool, 'Bash');
});

test('DR-5: the short force flag on a push is denied and a normal push is allowed', () => {
  const push = ['git', 'push'].join(' ');
  const shortFlag = ['-', 'f'].join('');
  assert.equal(decision(pre('Bash', { command: `${push} ${shortFlag} origin main` })), 'deny');
  assert.equal(decision(pre('Bash', { command: `${push} origin ${shortFlag}` })), 'deny');
  assert.deepEqual(pre('Bash', { command: `${push} origin cursor/x-5bf6` }), {});
});
