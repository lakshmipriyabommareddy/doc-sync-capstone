import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', ...options });
  if (result.status !== 0) {
    process.stderr.write(`${command} ${args.join(' ')} failed\n${result.stdout ?? ''}${result.stderr ?? ''}`);
    process.exit(1);
  }
  return result.stdout;
}

function listJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJs(full);
    return full.endsWith('.js') ? [full] : [];
  });
}

const files = [...listJs(path.join(root, 'src')), ...listJs(path.join(root, 'web'))];
for (const file of files) run(process.execPath, ['--check', file]);
process.stdout.write(`syntax ok: ${files.length} files\n`);

run(process.execPath, ['--test', ...fs.readdirSync(path.join(root, 'test')).filter((f) => f.endsWith('.test.js')).map((f) => path.join('test', f))], {
  env: { ...process.env, NODE_NO_WARNINGS: '1' },
});
process.stdout.write('unit and integration tests ok\n');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
const npmCli = process.env.npm_execpath;
const npm = (args) => (npmCli ? run(process.execPath, [npmCli, ...args]) : run('npm', args));
const packed = JSON.parse(npm(['pack', '--json', '--pack-destination', dist]));
const artefact = path.join(dist, packed[0].filename);
const sha256 = createHash('sha256').update(fs.readFileSync(artefact)).digest('hex');
const manifest = {
  artefact: packed[0].filename,
  sha256,
  sizeBytes: fs.statSync(artefact).size,
  files: packed[0].files.map((f) => f.path),
  builtAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(dist, 'MANIFEST.json'), `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`artefact: dist/${manifest.artefact}\nsha256: ${sha256}\n`);
