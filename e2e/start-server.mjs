import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/server.js';

export const E2E_ROOT = path.join(os.tmpdir(), 'docsync-e2e');

export function resetRoot() {
  fs.rmSync(E2E_ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(E2E_ROOT, 'sources'), { recursive: true });
  fs.mkdirSync(path.join(E2E_ROOT, 'docs'), { recursive: true });
  fs.copyFileSync(new URL('../sources/billing-api.json', import.meta.url), path.join(E2E_ROOT, 'sources', 'billing-api.json'));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  resetRoot();
  const app = await createApp({ root: E2E_ROOT, dbPath: path.join(E2E_ROOT, 'data', 'history.sqlite') });
  const port = await app.listen(3100);
  process.stdout.write(`e2e console on http://127.0.0.1:${port}\n`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.close().then(() => process.exit(0)));
}
