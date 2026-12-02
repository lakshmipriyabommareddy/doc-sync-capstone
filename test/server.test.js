import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { createApp } from '../src/server.js';
import { cleanup, makeRepo } from './helpers.js';

let root;
let app;
let base;
let port;

before(async () => {
  root = makeRepo([
    { method: 'GET', path: '/a', summary: 's', auth: 'Bearer token required', owner: 'team' },
    { method: 'POST', path: '/a', summary: 's', auth: 'Bearer token required' },
  ]);
  app = await createApp({ root });
  port = await app.listen(0);
  base = `http://127.0.0.1:${port}`;
});

after(async () => {
  await app.close();
  cleanup(root);
});

const post = (body = '{}', headers = {}, url = '/api/sync') =>
  fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });

test('health, endpoints and security headers', async () => {
  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.match(health.headers.get('content-security-policy'), /default-src 'self'/);
  const { endpoints } = await (await fetch(`${base}/api/endpoints`)).json();
  assert.equal(endpoints.length, 2);
  assert.deepEqual(endpoints[1].notFound, ['owner']);
});

test('sync writes docs/API.md, records history and passes the quality check', async () => {
  assert.equal((await fetch(`${base}/api/api-md`)).status, 404);
  const response = await post();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { passed: true, endpointsChecked: 2, notFoundCount: 1 });
  assert.ok(fs.existsSync(path.join(root, 'docs', 'API.md')));
  const markdown = await (await fetch(`${base}/api/api-md`)).text();
  assert.match(markdown, /^# Billing API/);
  const history = await (await fetch(`${base}/api/history`)).json();
  assert.equal(history.runs[0].status, 'ok');
});

test('D2: POST requires JSON content type, local Host and same Origin', async () => {
  const wrongType = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
  assert.equal(wrongType.status, 415);
  const foreign = await post('{}', { Origin: 'http://evil.example' });
  assert.equal(foreign.status, 403);
  const same = await post('{}', { Origin: base });
  assert.equal(same.status, 200);
});

test('D1: the output can only be a .md file under docs/', async () => {
  for (const out of ['../escape.md', 'sources/billing-api.json', 'docs/x.txt', '/etc/passwd', 'src/x.md']) {
    const response = await post(JSON.stringify({ out }));
    assert.equal(response.status, 400, out);
  }
  assert.equal((await post(JSON.stringify({ out: 'docs/copy.md' }))).status, 200);
  assert.ok(fs.existsSync(path.join(root, 'docs', 'copy.md')));
  assert.equal(fs.existsSync(path.join(root, '..', 'escape.md')), false);
});

test('a request cannot choose the source file', async () => {
  const response = await post(JSON.stringify({ source: '/etc/passwd' }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).endpointsChecked, 2);
});

test('malformed bodies are rejected', async () => {
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('[1]')).status, 400);
  assert.equal((await post('x'.repeat(5000))).status, 400);
});

test('D6: concurrent syncs all succeed and leave a valid document', async () => {
  const results = await Promise.all(Array.from({ length: 8 }, () => post()));
  assert.ok(results.every((r) => r.status === 200));
  assert.deepEqual(fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.tmp')), []);
});

test('D7: static files stay inside web/', async () => {
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/app.js`)).headers.get('content-type'), 'text/javascript; charset=utf-8');
  for (const bad of ['/%2e%2e/package.json', '/..%2fpackage.json', '/package.json', '/%zz']) {
    assert.ok([400, 404].includes((await fetch(base + bad)).status), bad);
  }
});

test('D10: a broken source returns a sanitised error and is logged', async () => {
  fs.writeFileSync(path.join(root, 'sources', 'billing-api.json'), 'password=hunter2 {');
  const response = await post();
  assert.equal(response.status, 400);
  const text = await response.text();
  assert.ok(!text.includes('hunter2'));
  const history = await (await fetch(`${base}/api/history`)).json();
  assert.equal(history.runs[0].status, 'error');
  assert.ok(!JSON.stringify(history).includes('hunter2'));
});

test('review F1: GET requests with a foreign Host header are refused (DNS rebinding)', async () => {
  const { status } = await new Promise((resolve, reject) => {
    import('node:http').then(({ default: http }) => {
      const req = http.request({ host: '127.0.0.1', port, path: '/api/endpoints', headers: { Host: 'evil.example' } }, (res) => {
        res.resume();
        resolve({ status: res.statusCode });
      });
      req.on('error', reject);
      req.end();
    });
  });
  assert.equal(status, 403);
});

test('review F2: a hand-written document is never overwritten', async () => {
  fs.writeFileSync(path.join(root, 'sources', 'billing-api.json'), JSON.stringify({ endpoints: [] }));
  const mine = path.join(root, 'docs', 'requirements.md');
  fs.writeFileSync(mine, '# My requirements\n');
  const response = await post(JSON.stringify({ out: 'docs/requirements.md' }));
  assert.equal(response.status, 400);
  assert.equal(fs.readFileSync(mine, 'utf8'), '# My requirements\n');
  assert.equal((await post(JSON.stringify({ out: 'docs/copy.md' }))).status, 200);
  assert.equal((await post(JSON.stringify({ out: 'docs/copy.md' }))).status, 200);
});

test('DR-11: a malformed Origin is refused with 403 and nothing is written', async () => {
  const target = path.join(root, 'docs', 'origin-check.md');
  const response = await post(JSON.stringify({ out: 'docs/origin-check.md' }), { Origin: 'null' });
  assert.equal(response.status, 403);
  assert.equal(fs.existsSync(target), false);
});

test('DR-8: a valid JSON body over the 4096 byte cap is refused as too large', async () => {
  const body = JSON.stringify({ out: 'docs/' + 'a'.repeat(5000) + '.md' });
  assert.ok(Buffer.byteLength(body) > 4096);
  const response = await post(body);
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /Request body is too large/);
});

test('DR-8: a sibling file next to the web directory is not served through an encoded parent path', async () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'docsync-web-'));
  const webDir = path.join(parent, 'web');
  fs.mkdirSync(webDir);
  fs.writeFileSync(path.join(webDir, 'index.html'), '<p>ok</p>');
  fs.writeFileSync(path.join(parent, 'web-secret.html'), '<p>outside</p>');
  const isolated = await createApp({ root, webDir, dbPath: path.join(parent, 'history.db') });
  const isolatedPort = await isolated.listen(0);
  try {
    const inside = await fetch(`http://127.0.0.1:${isolatedPort}/`);
    assert.equal(inside.status, 200);
    for (const bad of ['/%2e%2e/web-secret.html', '/..%2fweb-secret.html', '/..%5cweb-secret.html']) {
      const response = await fetch(`http://127.0.0.1:${isolatedPort}${bad}`);
      assert.equal(response.status, 404, bad);
    }
  } finally {
    await isolated.close();
    fs.rmSync(parent, { recursive: true, force: true });
  }
});
