import fs from 'node:fs';
import path from 'node:path';
import { SyncError } from './errors.js';
import { repositoryRoot, resolveWithinRoot } from './paths.js';
import { lineContainsSecret } from './quality.js';
import { displayValue, NOT_FOUND } from './redact.js';

export const REQUIRED_FIELDS = ['method', 'path', 'summary', 'auth', 'owner'];
export const MAX_SOURCE_BYTES = 1024 * 1024;
export const EMPTY_STATUS_LINE = 'No endpoints are defined.';

export function loadEndpoints(sourcePath = 'sources/billing-api.json', { root } = {}) {
  const repo = repositoryRoot(root);
  const source = resolveWithinRoot(sourcePath, repo);
  let raw;
  try {
    const stat = fs.statSync(source);
    if (!stat.isFile()) throw new Error('not a file');
    if (stat.size > MAX_SOURCE_BYTES) throw new SyncError('Source file is too large');
    raw = fs.readFileSync(source, 'utf8');
  } catch (error) {
    if (error instanceof SyncError) throw error;
    throw new SyncError(`Cannot read source file: ${path.basename(source)}`);
  }
  if (raw.trim() === '') throw new SyncError('Source file is empty');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new SyncError('Source is not valid JSON');
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.endpoints)) {
    throw new SyncError('Source must be an object containing an endpoints array');
  }
  if (data.endpoints.some((e) => e === null || typeof e !== 'object' || Array.isArray(e))) {
    throw new SyncError('Every endpoint must be an object');
  }
  return { source, endpoints: data.endpoints };
}

/** Endpoints as they will appear in the document (redacted, Not Found filled in). */
export function describeEndpoints(endpoints) {
  return endpoints.map((endpoint) => {
    const fields = {};
    const notFound = [];
    for (const field of REQUIRED_FIELDS) {
      fields[field] = displayValue(endpoint[field]);
      if (fields[field] === NOT_FOUND) notFound.push(field);
    }
    return { ...fields, notFound };
  });
}

const title = (field) => field.charAt(0).toUpperCase() + field.slice(1);

export function render(endpoints) {
  const lines = ['# Billing API', '', 'Generated from `sources/billing-api.json`.', ''];
  if (endpoints.length === 0) {
    lines.push(EMPTY_STATUS_LINE, '');
    return lines.join('\n');
  }
  describeEndpoints(endpoints).forEach((endpoint, index) => {
    if (index > 0) lines.push('');
    lines.push(`## ${endpoint.method} ${endpoint.path}`, '');
    for (const field of REQUIRED_FIELDS) lines.push(`- **${title(field)}:** ${endpoint[field]}`);
  });
  lines.push('');
  return lines.join('\n');
}

export function syncDocs(sourcePath = 'sources/billing-api.json', outputPath = 'docs/API.md', { root } = {}) {
  const repo = repositoryRoot(root);
  const { source, endpoints } = loadEndpoints(sourcePath, { root: repo });
  const output = resolveWithinRoot(outputPath, repo);
  if (output === source) throw new SyncError('Destination must not be the source file');
  if (fs.existsSync(output) && fs.statSync(output).isDirectory()) {
    throw new SyncError('Destination must be a file');
  }
  const content = render(endpoints);
  if (content.split(/\r?\n/).some(lineContainsSecret)) {
    throw new SyncError(`Rendered document contains a secret pattern: ${path.basename(output)}`);
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const temporary = `${output}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(temporary, content, 'utf8');
    fs.renameSync(temporary, output);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
  return output;
}
