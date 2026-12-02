---
name: security-review
description: Security checklist for the local documentation sync server and CLI. Use in the design review and the code review.
---
# Security checklist

- File writes: output restricted to `docs/*.md`; destination is never the source; atomic write.
- Paths: real-path confinement to the repository root (symlinks), no URLs.
- Local server: loopback bind, JSON-only POST, Host and Origin checks, body size cap.
- Browser: `textContent` only, CSP `default-src 'self'`, `nosniff`.
- Secrets: `Bearer <value>`, Basic, JWT, cloud keys, private keys are replaced by `Not Found`; only whole-phrase descriptive text such as `Bearer token required` is kept.
- Errors: messages name files but never echo file content.
- Dependencies: runtime has none; dev dependency is Playwright only. Run `npm audit`.
- Concurrency: syncs are serialised.
Each control needs a test that fails when the control is removed.
