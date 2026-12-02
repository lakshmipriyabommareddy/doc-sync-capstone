import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SyncError } from './errors.js';
import { openHistory } from './history.js';
import { repositoryRoot, resolveWithinRoot } from './paths.js';
import { checkDocumentQuality } from './quality.js';
import { describeEndpoints, loadEndpoints, syncDocs } from './sync.js';

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SOURCE = 'sources/billing-api.json';
const DEFAULT_OUTPUT = 'docs/API.md';
const MAX_BODY_BYTES = 4096;
const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  const payload = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': type });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    req.on('end', () =>
      size > MAX_BODY_BYTES ? reject(new SyncError('Request body is too large')) : resolve(Buffer.concat(chunks).toString('utf8')),
    );
    req.on('error', reject);
  });
}

const GENERATED_MARKER = '# Billing API';

function outputWithinDocs(requested, repo) {
  const resolved = resolveWithinRoot(requested, repo);
  const relative = path.relative(path.join(repo, 'docs'), resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative) || !resolved.endsWith('.md')) {
    throw new SyncError('Output must be a .md file under docs/');
  }
  return requested;
}

export async function createApp({ root, webDir: webDirectory = path.join(APP_DIR, 'web'), dbPath } = {}) {
  const repo = repositoryRoot(root);
  const webDir = path.resolve(webDirectory);
  const history = await openHistory({ dbPath });
  let queue = Promise.resolve();

  const server = http.createServer();

  function refuseForeignFile(output) {
    const target = resolveWithinRoot(output, repo);
    if (fs.existsSync(target) && !fs.readFileSync(target, 'utf8').startsWith(GENERATED_MARKER)) {
      throw new SyncError('Refusing to overwrite a file that is not a generated Billing API document');
    }
  }

  function allowedHosts() {
    const { port } = server.address();
    return new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  }

  function assertAllowedHost(req) {
    if (!allowedHosts().has(req.headers.host ?? '')) throw Object.assign(new SyncError('Host not allowed'), { status: 403 });
  }

  function assertSameOriginJsonPost(req) {
    const hosts = allowedHosts();
    const origin = req.headers.origin;
    if (origin !== undefined) {
      let originHost = null;
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = null;
      }
      if (originHost === null || !hosts.has(originHost)) {
        throw Object.assign(new SyncError('Origin not allowed'), { status: 403 });
      }
    }
    const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    if (type !== 'application/json') {
      throw Object.assign(new SyncError('Content-Type must be application/json'), { status: 415 });
    }
  }

  async function runSync(body) {
    const output = body.out === undefined ? DEFAULT_OUTPUT : outputWithinDocs(String(body.out), repo);
    refuseForeignFile(output);
    let endpoints = 0;
    try {
      syncDocs(DEFAULT_SOURCE, output, { root: repo });
      const report = checkDocumentQuality(DEFAULT_SOURCE, output, { root: repo });
      endpoints = report.endpointsChecked;
      history.record({ status: 'ok', endpoints, notFound: report.notFoundCount });
      return report;
    } catch (error) {
      history.record({
        status: 'error',
        endpoints,
        error: error instanceof SyncError ? error.message : 'Unexpected error',
      });
      throw error;
    }
  }

  function serveStatic(pathname, res) {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return send(res, 400, { error: 'Bad request' });
    }
    const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
    const file = path.resolve(webDir, relative);
    const inside = file === webDir || file.startsWith(webDir + path.sep);
    const type = STATIC_TYPES[path.extname(file).toLowerCase()];
    if (!inside || !type || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      return send(res, 404, { error: 'Not found' });
    }
    return send(res, 200, fs.readFileSync(file), type);
  }

  async function handle(req, res) {
    assertAllowedHost(req);
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;
    if (req.method === 'GET' && pathname === '/api/health') return send(res, 200, { status: 'ok' });
    if (req.method === 'GET' && pathname === '/api/endpoints') {
      const { endpoints } = loadEndpoints(DEFAULT_SOURCE, { root: repo });
      return send(res, 200, { endpoints: describeEndpoints(endpoints) });
    }
    if (req.method === 'GET' && pathname === '/api/api-md') {
      const target = resolveWithinRoot(DEFAULT_OUTPUT, repo);
      if (!fs.existsSync(target)) return send(res, 404, { error: 'docs/API.md has not been generated yet' });
      return send(res, 200, fs.readFileSync(target, 'utf8'), 'text/markdown; charset=utf-8');
    }
    if (req.method === 'GET' && pathname === '/api/history') {
      return send(res, 200, { mode: history.mode, runs: history.list(20) });
    }
    if (req.method === 'POST' && pathname === '/api/sync') {
      assertSameOriginJsonPost(req);
      const raw = await readBody(req);
      let body = {};
      if (raw.trim() !== '') {
        try {
          body = JSON.parse(raw);
        } catch {
          throw new SyncError('Request body is not valid JSON');
        }
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw new SyncError('Request body must be a JSON object');
        }
      }
      const run = queue.then(() => runSync(body));
      queue = run.catch(() => {});
      return send(res, 200, await run);
    }
    if (req.method === 'GET' && !pathname.startsWith('/api/')) return serveStatic(pathname, res);
    return send(res, pathname.startsWith('/api/') ? 404 : 405, { error: 'Not found' });
  }

  server.on('request', (req, res) => {
    handle(req, res).catch((error) => {
      if (res.headersSent) return res.end();
      if (error instanceof SyncError) return send(res, error.status ?? 400, { error: error.message });
      return send(res, 500, { error: 'Unexpected error' });
    });
  });

  return {
    server,
    history,
    listen(port = 0, host = '127.0.0.1') {
      return new Promise((resolve) => server.listen(port, host, () => resolve(server.address().port)));
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
      history.close();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.env.DOCSYNC_ROOT ?? process.cwd();
  const app = await createApp({ root, dbPath: path.join(path.resolve(root), 'data', 'history.sqlite') });
  const port = await app.listen(Number(process.env.PORT ?? 3000));
  process.stdout.write(`Documentation Sync console: http://127.0.0.1:${port} (history: ${app.history.mode})\n`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.close().then(() => process.exit(0)));
}
