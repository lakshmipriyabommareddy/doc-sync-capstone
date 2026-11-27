import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openHistory } from '../src/history.js';

test('memory fallback records newest first (D8)', async () => {
  const history = await openHistory();
  assert.equal(history.mode, 'memory');
  history.record({ status: 'ok', endpoints: 2, notFound: 1 });
  history.record({ status: 'error', error: 'Source is not valid JSON' });
  const [latest, previous] = history.list();
  assert.equal(latest.status, 'error');
  assert.equal(previous.endpoints, 2);
});

test('sqlite history persists across opens', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hist-'));
  const dbPath = path.join(dir, 'data', 'h.sqlite');
  try {
    const first = await openHistory({ dbPath });
    if (first.mode !== 'sqlite') return;
    first.record({ status: 'ok', endpoints: 3, notFound: 0 });
    first.close();
    const second = await openHistory({ dbPath });
    assert.equal(second.list()[0].endpoints, 3);
    second.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('an unusable database path falls back to memory', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hist-'));
  try {
    const blocker = path.join(dir, 'file');
    fs.writeFileSync(blocker, 'x');
    const history = await openHistory({ dbPath: path.join(blocker, 'sub', 'h.sqlite') });
    assert.equal(history.mode, 'memory');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('review F3: history keeps only the most recent 500 runs', async () => {
  const history = await openHistory();
  for (let i = 0; i < 520; i += 1) history.record({ status: 'ok', endpoints: i });
  const runs = history.list(1000);
  assert.equal(runs.length, 500);
  assert.equal(runs[0].endpoints, 519);
});

test('review F3: sqlite history is pruned too', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hist-'));
  try {
    const history = await openHistory({ dbPath: path.join(dir, 'h.sqlite') });
    if (history.mode !== 'sqlite') return;
    for (let i = 0; i < 510; i += 1) history.record({ status: 'ok', endpoints: i });
    assert.equal(history.list(1000).length, 500);
    history.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
