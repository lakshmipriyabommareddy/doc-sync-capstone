import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveWithinRoot } from '../src/paths.js';
import { SyncError } from '../src/errors.js';
import { cleanup, makeRepo } from './helpers.js';

test('paths inside the root resolve', () => {
  const root = makeRepo();
  try {
    assert.equal(resolveWithinRoot('docs/API.md', root), path.join(fs.realpathSync(root), 'docs', 'API.md'));
  } finally {
    cleanup(root);
  }
});

test('traversal, absolute outside paths and URLs are rejected', () => {
  const root = makeRepo();
  try {
    for (const bad of ['../x.md', 'docs/../../x.md', '/etc/passwd', 'https://example.com/a.json', 'file:///etc/passwd']) {
      assert.throws(() => resolveWithinRoot(bad, root), SyncError, bad);
    }
  } finally {
    cleanup(root);
  }
});

test('symlink escaping the repository is rejected (D5)', (t) => {
  const root = makeRepo();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'outside-'));
  try {
    try {
      fs.symlinkSync(outside, path.join(root, 'docs', 'link'), 'dir');
    } catch (error) {
      if (error.code === 'EPERM' || error.code === 'EACCES') {
        t.skip('creating symlinks needs Developer Mode or administrator rights on Windows');
        return;
      }
      throw error;
    }
    assert.throws(() => resolveWithinRoot('docs/link/x.md', root), SyncError);
  } finally {
    cleanup(root);
    cleanup(outside);
  }
});
