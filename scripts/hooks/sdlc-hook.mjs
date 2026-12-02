// Copilot hook handler. Usage: node scripts/hooks/sdlc-hook.mjs <event>
// Reads the event JSON from stdin and prints a JSON decision. It never throws:
// any failure prints "{}" (fail-open) so a broken hook cannot block the session.
import { audit, readStdin, reasonFor, statusSummary } from './guards.mjs';

const event = process.argv[2];

try {
  let input = {};
  const raw = readStdin();
  if (raw.trim() !== '') input = JSON.parse(raw);
  let output = {};
  if (event === 'preToolUse') {
    const reason = reasonFor(String(input.toolName ?? ''), input.toolArgs);
    if (reason) output = { permissionDecision: 'deny', permissionDecisionReason: reason };
  } else if (event === 'sessionStart') output = { additionalContext: statusSummary(process.cwd()) };
  else if (event === 'subagentStart') {
    output = { additionalContext: 'Human gate rule: finish your step, show the artefact, and wait for the person to approve. Never approve for them. Report failures honestly.' };
    audit(process.cwd(), event, input.agentName);
  } else if (event === 'postToolUse') audit(process.cwd(), event, input.toolName);
  process.stdout.write(JSON.stringify(output));
} catch {
  process.stdout.write('{}');
}
