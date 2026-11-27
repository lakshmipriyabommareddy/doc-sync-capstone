// Copilot hook handler. Usage: node scripts/hooks/sdlc-hook.mjs <event>
// Reads the event JSON from stdin and prints a JSON decision. It never throws:
// any failure prints "{}" (fail-open) so a broken hook cannot block the session.
import fs from 'node:fs';
import path from 'node:path';

const event = process.argv[2];
const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /gh[pousr]_[A-Za-z0-9]{36,}/,
  /github_pat_[A-Za-z0-9_]{50,}/,
  /ATATT[A-Za-z0-9_\-=]{40,}/,
  /sk_(?:live|test)_[A-Za-z0-9]{20,}/,
  /xox[baprs]-[A-Za-z0-9-]{20,}/,
  /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const PROTECTED = /(?:^|[^\w.-])(?:\.github[\\/]+hooks|scripts[\\/]+hooks)[\\/]+/;
const EDIT_TOOLS = /^(edit|create|write|apply_patch|str_replace|replace|insert)/i;

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function deny(reason) {
  return { permissionDecision: 'deny', permissionDecisionReason: reason };
}

function preToolUse(input) {
  const toolName = String(input.toolName ?? '');
  const args = typeof input.toolArgs === 'string' ? input.toolArgs : JSON.stringify(input.toolArgs ?? {});
  if (SECRET_PATTERNS.some((pattern) => pattern.test(args))) {
    return deny('The tool call contains what looks like a credential. Remove it and use an environment variable or the MCP server login.');
  }
  if (EDIT_TOOLS.test(toolName) && PROTECTED.test(args)) {
    return deny('Hook files are protected during an SDLC run. Ask the person to change them outside the pipeline.');
  }
  if (/git\s+push\b[^"]*(--force\b|\s-f\b)/.test(args)) {
    return deny('Force pushes are not allowed in the SDLC.');
  }
  return {};
}

function statusSummary() {
  const file = path.join(process.cwd(), 'docs', 'sdlc-status.md');
  if (!fs.existsSync(file)) return 'docs/sdlc-status.md does not exist yet; the SDLC has not started.';
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter((line) => /^\| [1-8] \|/.test(line));
  return `SDLC gates (docs/sdlc-status.md):\n${rows.map((row) => row.split('|').slice(1, 7).map((c) => c.trim()).join(' | ')).join('\n')}`;
}

function audit(input) {
  const dir = path.join(process.cwd(), '.sdlc');
  fs.mkdirSync(dir, { recursive: true });
  const entry = { time: new Date().toISOString(), event, tool: input.toolName ?? input.agentName ?? null };
  fs.appendFileSync(path.join(dir, 'audit.log'), `${JSON.stringify(entry)}\n`);
}

try {
  let input = {};
  const raw = readStdin();
  if (raw.trim() !== '') input = JSON.parse(raw);
  let output = {};
  if (event === 'preToolUse') output = preToolUse(input);
  else if (event === 'sessionStart') output = { additionalContext: statusSummary() };
  else if (event === 'subagentStart') {
    output = { additionalContext: 'Human gate rule: finish your step, show the artefact, and wait for the person to approve. Never approve for them. Report failures honestly.' };
    audit(input);
  } else if (event === 'postToolUse') audit(input);
  process.stdout.write(JSON.stringify(output));
} catch {
  process.stdout.write('{}');
}
