// Guard rules shared by the Copilot and Claude Code hook handlers. Each handler adapts its own input and output format.
import fs from 'node:fs';
import path from 'node:path';

export const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /gh[pousr]_[A-Za-z0-9]{36,}/,
  /github_pat_[A-Za-z0-9_]{50,}/,
  /ATATT[A-Za-z0-9_\-=]{40,}/,
  /sk_(?:live|test)_[A-Za-z0-9]{20,}/,
  /xox[baprs]-[A-Za-z0-9-]{20,}/,
  /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const PROTECTED = /(?:^|[^\w.-])(?:(?:\.github|scripts)[\\/]+hooks[\\/]+|\.claude[\\/]+settings(?:\.local)?\.json)/;
const EDIT_TOOLS = /^(edit|multiedit|create|write|apply_patch|str_replace|replace|insert|notebookedit)/i;

export function reasonFor(toolName, args) {
  const text = typeof args === 'string' ? args : JSON.stringify(args ?? {});
  if (SECRET_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'The tool call contains what looks like a credential. Remove it and use an environment variable or the MCP server login.';
  }
  if (EDIT_TOOLS.test(toolName) && PROTECTED.test(text)) {
    return 'Hook files are protected during an SDLC run. Ask the person to change them outside the pipeline.';
  }
  if (/git\s+push\b[^"]*(--force\b|\s-f\b)/.test(text)) {
    return 'Force pushes are not allowed in the SDLC.';
  }
  return null;
}

export function statusSummary(baseDir) {
  const file = path.join(baseDir, 'docs', 'sdlc-status.md');
  if (!fs.existsSync(file)) return 'docs/sdlc-status.md does not exist yet; the SDLC has not started.';
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter((line) => /^\| [1-8] \|/.test(line));
  return `SDLC gates (docs/sdlc-status.md):\n${rows.map((row) => row.split('|').slice(1, 7).map((c) => c.trim()).join(' | ')).join('\n')}`;
}

export function audit(baseDir, event, tool) {
  const dir = path.join(baseDir, '.sdlc');
  fs.mkdirSync(dir, { recursive: true });
  const entry = { time: new Date().toISOString(), event, tool: tool ?? null };
  fs.appendFileSync(path.join(dir, 'audit.log'), `${JSON.stringify(entry)}\n`);
}

export function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}
