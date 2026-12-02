import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cleanup, makeRepo } from './helpers.js';

const cli = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/cli.js');
const run = (args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('cli writes the document and exits 0', () => {
  const root = makeRepo();
  try {
    const result = run(['sources/billing-api.json', '--root', root]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(path.join(root, 'docs', 'API.md')));
  } finally {
    cleanup(root);
  }
});

test('cli exits 1 with a clear message on bad input', () => {
  const root = makeRepo('not json');
  try {
    const result = run(['sources/billing-api.json', '--root', root]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not valid JSON/);
  } finally {
    cleanup(root);
  }
});

test('cli --verify-only checks without writing', () => {
  const root = makeRepo();
  try {
    assert.equal(run(['sources/billing-api.json', '--root', root, '--verify-only']).status, 1);
    assert.equal(run(['sources/billing-api.json', '--root', root]).status, 0);
    assert.equal(run(['sources/billing-api.json', '--root', root, '--verify-only']).status, 0);
  } finally {
    cleanup(root);
  }
});

test('FR-8: an unknown option exits 2 with a message that names no file content', () => {
  const root = makeRepo();
  try {
    const result = run(['sources/billing-api.json', '--root', root, '--no-such-option']);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /^error: /);
    assert.match(result.stderr, /no-such-option/);
    assert.ok(!result.stderr.includes('billing'));
    assert.equal(fs.existsSync(path.join(root, 'docs', 'API.md')), false);
  } finally {
    cleanup(root);
  }
});

test('F-3: an unknown option never echoes the value typed after the equals sign', () => {
  const root = makeRepo();
  try {
    const value = ['sk', 'live', 'abcdef123456'].join('_');
    const result = run(['sources/billing-api.json', '--root', root, `--no-such-option=${value}`]);
    assert.equal(result.status, 2);
    assert.ok(!result.stderr.includes(value), result.stderr);
    assert.match(result.stderr, /^error: unknown option/);
  } finally {
    cleanup(root);
  }
});
