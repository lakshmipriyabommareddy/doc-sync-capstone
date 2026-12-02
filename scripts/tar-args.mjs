import path from 'node:path';

const relativeTo = (root, file) => path.relative(root, file).split(path.sep).join('/');

/**
 * Build the tar command for extracting the artefact. Paths are relative to the repository root and use forward
 * slashes: GNU tar reads "C:" in an absolute Windows path as a remote host name and fails.
 */
export function extractCommand(root, archive, target) {
  return {
    cwd: root,
    args: ['-xzf', relativeTo(root, archive), '-C', relativeTo(root, target), '--strip-components=1'],
  };
}
