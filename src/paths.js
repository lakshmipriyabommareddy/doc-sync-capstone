import fs from 'node:fs';
import path from 'node:path';
import { SyncError } from './errors.js';

const URL_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

function realpathOfDeepestAncestor(target) {
  const rest = [];
  let current = target;
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    rest.unshift(path.basename(current));
    current = parent;
  }
  return path.join(fs.realpathSync(current), ...rest);
}

export function repositoryRoot(root) {
  return fs.realpathSync(path.resolve(root ?? process.cwd()));
}

/** Resolve a user path inside the repository root, following symlinks. */
export function resolveWithinRoot(input, root) {
  const text = String(input);
  if (URL_SCHEME.test(text.trim())) {
    throw new SyncError('Remote API URLs are out of scope; local JSON only');
  }
  const candidate = path.isAbsolute(text) ? text : path.join(root, text);
  const resolved = realpathOfDeepestAncestor(path.resolve(candidate));
  const relative = path.relative(root, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new SyncError(`Path escapes repository root: ${text}`);
  }
  return resolved;
}
