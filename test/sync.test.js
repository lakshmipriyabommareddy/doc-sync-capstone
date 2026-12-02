import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SyncError } from '../src/errors.js';
import { checkDocumentQuality } from '../src/quality.js';
import { EMPTY_STATUS_LINE, MAX_SOURCE_BYTES, syncDocs } from '../src/sync.js';
import { cleanup, makeRepo } from './helpers.js';

const read = (root, file = 'docs/API.md') => fs.readFileSync(path.join(root, file), 'utf8');

test('generates the document with all five fields', () => {
  const root = makeRepo();
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    const text = read(root);
    assert.match(text, /^# Billing API/);
    for (const label of ['Method', 'Path', 'Summary', 'Auth', 'Owner']) assert.match(text, new RegExp(`\\*\\*${label}:\\*\\*`));
  } finally {
    cleanup(root);
  }
});

test('missing and empty fields are written as Not Found', () => {
  const root = makeRepo([{ method: 'GET', path: '/x', summary: '', auth: null }]);
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    const text = read(root);
    assert.equal((text.match(/Not Found/g) ?? []).length, 3);
    assert.equal(checkDocumentQuality('sources/billing-api.json', 'docs/API.md', { root }).notFoundCount, 3);
  } finally {
    cleanup(root);
  }
});

test('empty endpoint list produces the status line', () => {
  const root = makeRepo([]);
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    assert.ok(read(root).includes(EMPTY_STATUS_LINE));
    assert.equal(checkDocumentQuality('sources/billing-api.json', 'docs/API.md', { root }).passed, true);
  } finally {
    cleanup(root);
  }
});

test('secrets in the source never reach the document', () => {
  const root = makeRepo([{ method: 'GET', path: '/x', summary: 's', auth: 'Bearer abc123def456ghi', owner: 'team' }]);
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    assert.ok(!read(root).includes('abc123def456ghi'));
  } finally {
    cleanup(root);
  }
});

test('invalid sources fail with a SyncError and leave no output', () => {
  const cases = ['', 'not json', '[]', '{"endpoints": "x"}', '{"endpoints": [1]}'];
  for (const content of cases) {
    const root = makeRepo(content);
    try {
      assert.throws(() => syncDocs('sources/billing-api.json', 'docs/API.md', { root }), SyncError, content);
      assert.equal(fs.existsSync(path.join(root, 'docs', 'API.md')), false);
    } finally {
      cleanup(root);
    }
  }
});

test('oversized source is rejected (D9)', () => {
  const root = makeRepo(JSON.stringify({ endpoints: [], pad: 'x'.repeat(MAX_SOURCE_BYTES) }));
  try {
    assert.throws(() => syncDocs('sources/billing-api.json', 'docs/API.md', { root }), /too large/);
  } finally {
    cleanup(root);
  }
});

test('destination cannot be the source file or a directory', () => {
  const root = makeRepo();
  try {
    assert.throws(() => syncDocs('sources/billing-api.json', 'sources/billing-api.json', { root }), /must not be the source/);
    assert.throws(() => syncDocs('sources/billing-api.json', 'docs', { root }), /must be a file/);
  } finally {
    cleanup(root);
  }
});

test('failed sync keeps the previous document and leaves no temp files (D6)', () => {
  const root = makeRepo();
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    const before = read(root);
    fs.writeFileSync(path.join(root, 'sources', 'billing-api.json'), 'broken');
    assert.throws(() => syncDocs('sources/billing-api.json', 'docs/API.md', { root }));
    assert.equal(read(root), before);
    assert.deepEqual(fs.readdirSync(path.join(root, 'docs')), ['API.md']);
  } finally {
    cleanup(root);
  }
});

test('quality check fails for a tampered document', () => {
  const root = makeRepo();
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    fs.appendFileSync(path.join(root, 'docs', 'API.md'), '\nTODO\n');
    assert.throws(() => checkDocumentQuality('sources/billing-api.json', 'docs/API.md', { root }), /placeholder/);
  } finally {
    cleanup(root);
  }
});

test('a heading that joins two clean fields into a secret is refused before the write (DR-7)', () => {
  const root = makeRepo();
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    const before = read(root);
    const method = ['Bear', 'er'].join('');
    const endpoint = { method, path: 'abc123', summary: 's', auth: 'none', owner: 'team' };
    fs.writeFileSync(path.join(root, 'sources', 'billing-api.json'), JSON.stringify({ endpoints: [endpoint] }));
    assert.throws(() => syncDocs('sources/billing-api.json', 'docs/API.md', { root }), SyncError);
    assert.equal(read(root), before);
    assert.deepEqual(fs.readdirSync(path.join(root, 'docs')), ['API.md']);
  } finally {
    cleanup(root);
  }
});

test('two runs on the same source give byte-identical files (NFR-6)', () => {
  const root = makeRepo();
  try {
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    const first = fs.readFileSync(path.join(root, 'docs', 'API.md'));
    syncDocs('sources/billing-api.json', 'docs/API.md', { root });
    assert.ok(first.equals(fs.readFileSync(path.join(root, 'docs', 'API.md'))));
  } finally {
    cleanup(root);
  }
});
