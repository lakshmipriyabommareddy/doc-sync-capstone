import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function makeRepo(endpoints = [{ method: 'GET', path: '/a', summary: 's', auth: 'Bearer token required', owner: 'team' }]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docsync-'));
  fs.mkdirSync(path.join(root, 'sources'));
  fs.mkdirSync(path.join(root, 'docs'));
  const source = typeof endpoints === 'string' ? endpoints : JSON.stringify({ endpoints });
  fs.writeFileSync(path.join(root, 'sources', 'billing-api.json'), source);
  return root;
}

export const cleanup = (root) => fs.rmSync(root, { recursive: true, force: true });
