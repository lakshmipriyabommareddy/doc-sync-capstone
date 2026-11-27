import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const hook = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../scripts/hooks/sdlc-hook.mjs');
const run = (event, input) => JSON.parse(spawnSync(process.execPath, [hook, event], { input, encoding: 'utf8' }).stdout);
const pre = (toolName, toolArgs) => run('preToolUse', JSON.stringify({ toolName, toolArgs }));

test('ordinary tool calls are allowed', () => {
  assert.deepEqual(pre('bash', { command: 'npm test' }), {});
  assert.deepEqual(pre('edit', { path: 'docs/API.md' }), {});
});

test('credentials in tool arguments are denied', () => {
  for (const secret of ['ghp_abcdefghijklmnopqrstuvwxyz0123456789', 'AKIAABCDEFGHIJKLMNOP', `ATATT${'x'.repeat(60)}`]) {
    assert.equal(pre('bash', { command: `echo ${secret}` }).permissionDecision, 'deny');
  }
});

test('hook files cannot be edited, but can be read', () => {
  assert.equal(pre('edit', { path: '.github/hooks/sdlc-hooks.json' }).permissionDecision, 'deny');
  assert.equal(pre('create', { path: 'C:\\repo\\scripts\\hooks\\x.mjs' }).permissionDecision, 'deny');
  assert.deepEqual(pre('view', { path: '.github/hooks/sdlc-hooks.json' }), {});
});

test('force pushes are denied', () => {
  assert.equal(pre('bash', { command: 'git push --force origin main' }).permissionDecision, 'deny');
});

test('malformed or empty input fails open', () => {
  assert.deepEqual(run('preToolUse', 'not json'), {});
  assert.deepEqual(run('preToolUse', ''), {});
});
