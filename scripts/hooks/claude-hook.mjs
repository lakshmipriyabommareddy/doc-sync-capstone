// Claude Code hook handler. Usage: node scripts/hooks/claude-hook.mjs <SessionStart|PreToolUse|PostToolUse>
// Claude Code sends the event JSON on stdin (hook_event_name, tool_name, tool_input, cwd) and reads
// hookSpecificOutput from stdout. It never throws: any failure prints "{}" (fail-open).
import { audit, readStdin, reasonFor, statusSummary } from './guards.mjs';

const event = process.argv[2];

try {
  const input = JSON.parse(readStdin() || '{}');
  const baseDir = typeof input.cwd === 'string' && input.cwd !== '' ? input.cwd : process.cwd();
  let hookSpecificOutput = null;
  if (event === 'PreToolUse') {
    const reason = reasonFor(String(input.tool_name ?? ''), input.tool_input);
    if (reason) hookSpecificOutput = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason };
  } else if (event === 'SessionStart') {
    hookSpecificOutput = { hookEventName: 'SessionStart', additionalContext: statusSummary(baseDir) };
  } else if (event === 'PostToolUse') {
    audit(baseDir, event, input.tool_name);
  }
  process.stdout.write(JSON.stringify(hookSpecificOutput ? { hookSpecificOutput } : {}));
} catch {
  process.stdout.write('{}');
}
