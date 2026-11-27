# Build and local deployment

Prerequisites: Node.js 22.5 or newer, npm. Playwright browsers are needed only for `npm run test:e2e` (`npx playwright install chromium`).

```bash
npm install            # dev dependency: @playwright/test
npm run build          # syntax check, unit and integration tests, npm pack -> dist/*.tgz + dist/MANIFEST.json
npm run deploy:local   # extract to .deploy/, start on 127.0.0.1:3000, health check
curl http://127.0.0.1:3000/api/health
npm run stop:local
```

Set `PORT` to use another port. The deployed copy keeps its own `docs/` and `data/history.sqlite` inside `.deploy/`.

`dist/MANIFEST.json` records the artefact name, size, sha256 and file list.
