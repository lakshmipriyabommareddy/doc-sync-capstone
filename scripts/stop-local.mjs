import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pidFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.deploy', 'server.pid');
if (!fs.existsSync(pidFile)) {
  process.stdout.write('No local deployment is running.\n');
} else {
  try {
    process.kill(Number(fs.readFileSync(pidFile, 'utf8')), 'SIGTERM');
    process.stdout.write('Stopped local deployment.\n');
  } catch {
    process.stdout.write('Process already stopped.\n');
  }
  fs.rmSync(pidFile);
}
