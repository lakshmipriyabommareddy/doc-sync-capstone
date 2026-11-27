// Turns the Copilot hooks off or on without editing JSON: node scripts/hooks-toggle.mjs off|on
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), '.github', 'hooks');
const active = path.join(dir, 'sdlc-hooks.json');
const parked = path.join(dir, 'sdlc-hooks.json.disabled');
const mode = process.argv[2];

if (mode === 'off' && fs.existsSync(active)) {
  fs.renameSync(active, parked);
  process.stdout.write('Hooks disabled. Reload the VS Code window.\n');
} else if (mode === 'on' && fs.existsSync(parked)) {
  fs.renameSync(parked, active);
  process.stdout.write('Hooks enabled. Reload the VS Code window.\n');
} else if (mode === 'off' || mode === 'on') {
  process.stdout.write(`Nothing to do: hooks are already ${mode}.\n`);
} else {
  process.stderr.write('Usage: node scripts/hooks-toggle.mjs off|on\n');
  process.exit(1);
}
