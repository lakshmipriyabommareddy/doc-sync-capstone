import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';


test('deploy: tar arguments are relative to the repository root, with no drive-letter path', async () => {
  const { extractCommand } = await import(new URL('../scripts/tar-args.mjs', import.meta.url));
  const root = path.resolve(os.tmpdir(), 'deploy-args-root');
  const { args, cwd } = extractCommand(root, path.join(root, 'dist', 'a.tgz'), path.join(root, '.deploy'));
  assert.equal(cwd, root);
  assert.deepEqual(args, ['-xzf', 'dist/a.tgz', '-C', '.deploy', '--strip-components=1']);
  for (const arg of args) {
    assert.doesNotMatch(arg, /^[A-Za-z]:/, arg);
    assert.ok(!arg.includes(String.fromCharCode(92)), arg);
  }
});

test('deploy: the relative tar command extracts a real archive', async () => {
  const { extractCommand } = await import(new URL('../scripts/tar-args.mjs', import.meta.url));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-tar-'));
  try {
    fs.mkdirSync(path.join(root, 'pkg', 'src'), { recursive: true });
    fs.writeFileSync(path.join(root, 'pkg', 'src', 'x.txt'), 'ok');
    fs.mkdirSync(path.join(root, 'dist'));
    const made = spawnSync('tar', ['-czf', 'dist/a.tgz', 'pkg'], { cwd: root, encoding: 'utf8' });
    assert.equal(made.status, 0, made.stderr);
    fs.mkdirSync(path.join(root, '.deploy'));
    const { args, cwd } = extractCommand(root, path.join(root, 'dist', 'a.tgz'), path.join(root, '.deploy'));
    const extracted = spawnSync('tar', args, { cwd, encoding: 'utf8' });
    assert.equal(extracted.status, 0, extracted.stderr);
    assert.equal(fs.readFileSync(path.join(root, '.deploy', 'src', 'x.txt'), 'utf8'), 'ok');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
