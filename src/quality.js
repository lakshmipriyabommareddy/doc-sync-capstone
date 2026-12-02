import fs from 'node:fs';
import { SyncError } from './errors.js';
import { repositoryRoot, resolveWithinRoot } from './paths.js';
import { containsSecret, NOT_FOUND } from './redact.js';
import { describeEndpoints, EMPTY_STATUS_LINE, loadEndpoints, REQUIRED_FIELDS } from './sync.js';

const PLACEHOLDER = /\b(TODO|TBD|FIXME)\b/;
/** Shared line check: the value after a field label, or the whole line. */
export function lineContainsSecret(line) {
  const value = line.includes(':** ') ? line.split(':** ').slice(1).join(':** ') : line;
  return containsSecret(value);
}

const title = (field) => field.charAt(0).toUpperCase() + field.slice(1);

/** Verify that the generated Markdown faithfully reflects the source. */
export function checkDocumentQuality(
  sourcePath = 'sources/billing-api.json',
  outputPath = 'docs/API.md',
  { root } = {},
) {
  const repo = repositoryRoot(root);
  const { endpoints } = loadEndpoints(sourcePath, { root: repo });
  const output = resolveWithinRoot(outputPath, repo);
  if (!fs.existsSync(output) || !fs.statSync(output).isFile()) {
    throw new SyncError(`Generated output does not exist: ${outputPath}`);
  }
  const content = fs.readFileSync(output, 'utf8');
  if (content.trim() === '') throw new SyncError('Generated output is empty');
  if (!content.startsWith('# Billing API')) throw new SyncError("Generated output must begin with '# Billing API'");
  for (const line of content.split(/\r?\n/)) {
    if (lineContainsSecret(line)) throw new SyncError('Generated output contains a secret pattern');
  }
  if (PLACEHOLDER.test(content)) throw new SyncError('Generated output contains placeholder markers (TODO/TBD/FIXME)');

  if (endpoints.length === 0) {
    if (!content.includes(EMPTY_STATUS_LINE)) throw new SyncError(`Empty endpoint list must render '${EMPTY_STATUS_LINE}'`);
    return { passed: true, endpointsChecked: 0, notFoundCount: 0 };
  }
  let notFoundCount = 0;
  for (const endpoint of describeEndpoints(endpoints)) {
    const heading = `## ${endpoint.method} ${endpoint.path}`;
    if (!content.includes(heading)) throw new SyncError(`Missing endpoint heading: ${heading}`);
    for (const field of REQUIRED_FIELDS) {
      const expected = `- **${title(field)}:** ${endpoint[field]}`;
      if (!content.includes(expected)) throw new SyncError(`Missing or mismatched field line: ${expected}`);
      if (endpoint[field] === NOT_FOUND) notFoundCount += 1;
    }
  }
  return { passed: true, endpointsChecked: endpoints.length, notFoundCount };
}
