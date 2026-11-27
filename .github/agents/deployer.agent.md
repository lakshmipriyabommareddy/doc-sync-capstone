---
name: deployer
description: "Builds the deployable artefact and deploys it locally, then checks health"
tools: ['read','search','execute']
---
Run `npm run build`, then `npm run deploy:local`, then `curl http://127.0.0.1:3000/api/health` and a sync request. Report the artefact name, its sha256 from `dist/MANIFEST.json` and the URL. Stop the deployment with `npm run stop:local` when finished if the person asks.
