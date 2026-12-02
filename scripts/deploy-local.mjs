import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractCommand } from './tar-args.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const target = path.join(root, '.deploy');
const port = Number(process.env.PORT ?? 3000);
const foreground = process.argv.includes('--foreground');

const manifestPath = path.join(dist, 'MANIFEST.json');
if (!fs.existsSync(manifestPath)) {
  process.stderr.write('No artefact found. Run "npm run build" first.\n');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });
const tar = extractCommand(root, path.join(dist, manifest.artefact), target);
const extract = spawnSync('tar', tar.args, { cwd: tar.cwd });
if (extract.status !== 0) {
  process.stderr.write(`Cannot extract artefact: ${extract.stderr}\n`);
  process.exit(1);
}

const child = spawn(process.execPath, ['src/server.js'], {
  cwd: target,
  env: { ...process.env, PORT: String(port), DOCSYNC_ROOT: target, NODE_NO_WARNINGS: '1' },
  stdio: foreground ? 'inherit' : ['ignore', fs.openSync(path.join(target, 'server.log'), 'a'), fs.openSync(path.join(target, 'server.log'), 'a')],
  detached: !foreground,
});

const url = `http://127.0.0.1:${port}`;
let healthy = false;
for (let attempt = 0; attempt < 40 && !healthy; attempt += 1) {
  await new Promise((resolve) => setTimeout(resolve, 250));
  try {
    healthy = (await fetch(`${url}/api/health`)).ok;
  } catch {
    healthy = false;
  }
}
if (!healthy) {
  process.stderr.write(`Deployment failed health check at ${url}/api/health (see .deploy/server.log)\n`);
  child.kill();
  process.exit(1);
}
fs.writeFileSync(path.join(target, 'server.pid'), String(child.pid));
process.stdout.write(`Deployed ${manifest.artefact} to .deploy/\nHealth check ok: ${url}/api/health\nConsole: ${url}\nStop with: npm run stop:local\n`);
if (!foreground) {
  child.unref();
  process.exit(0);
}
