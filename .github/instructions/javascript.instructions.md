---
applyTo: "src/**/*.js,web/**/*.js,scripts/**/*.mjs,test/**/*.js,e2e/**/*.js"
---
- ES modules only. Use the Node standard library; do not add runtime dependencies.
- Throw `SyncError` for expected failures with a message that names a file but never prints its content.
- Resolve every file path through `resolveWithinRoot`. Write files atomically (temp file plus rename).
- In `web/`, build DOM with `textContent`. Never use `innerHTML`, `eval` or inline scripts.
- Every behaviour change needs a failing test first (`node:test`), and every security control in `docs/design-review.md` needs a test that fails when the control is removed.
