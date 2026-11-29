const statusEl = document.getElementById('status');
const syncButton = document.getElementById('sync-btn');
const FIELDS = ['method', 'path', 'summary', 'auth', 'owner'];
const badge = document.getElementById('not-found-badge');

function updateNotFoundBadge(endpoints) {
  if (!endpoints) {
    badge.textContent = 'Not Found count unavailable';
    badge.dataset.state = 'error';
    return;
  }
  const count = endpoints.reduce((sum, endpoint) => sum + endpoint.notFound.length, 0);
  badge.textContent = `${count} ${count === 1 ? 'field' : 'fields'} Not Found`;
  badge.dataset.state = count > 0 ? 'warn' : 'ok';
}

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className = `status ${kind ?? ''}`.trim();
}

function cell(text, extraClass) {
  const td = document.createElement('td');
  td.textContent = text;
  if (extraClass) td.className = extraClass;
  return td;
}

async function getJson(url) {
  const response = await fetch(url);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? 'Request failed');
  return body;
}

async function loadEndpoints() {
  const body = document.getElementById('endpoints-body');
  const empty = document.getElementById('endpoints-empty');
  const problem = document.getElementById('endpoints-error');
  body.replaceChildren();
  problem.hidden = true;
  try {
    const { endpoints } = await getJson('/api/endpoints');
    updateNotFoundBadge(endpoints);
    empty.hidden = endpoints.length > 0;
    for (const endpoint of endpoints) {
      const row = document.createElement('tr');
      for (const field of FIELDS) {
        row.append(cell(endpoint[field], endpoint.notFound.includes(field) ? 'nf' : ''));
      }
      body.append(row);
    }
  } catch (error) {
    updateNotFoundBadge(null);
    empty.hidden = true;
    problem.textContent = error.message;
    problem.hidden = false;
  }
}

async function loadPreview() {
  const preview = document.getElementById('preview');
  const response = await fetch('/api/api-md');
  preview.textContent = response.ok ? await response.text() : 'docs/API.md has not been generated yet.';
}

async function loadHistory() {
  const body = document.getElementById('history-body');
  body.replaceChildren();
  const { mode, runs } = await getJson('/api/history');
  document.getElementById('history-mode').textContent = `(${mode})`;
  for (const run of runs) {
    const row = document.createElement('tr');
    row.append(
      cell(new Date(run.startedAt).toLocaleString()),
      cell(run.status),
      cell(String(run.endpoints)),
      cell(String(run.notFound)),
      cell(run.error ?? '', run.error ? 'err' : ''),
    );
    body.append(row);
  }
}

async function refresh() {
  await Promise.all([loadEndpoints(), loadPreview(), loadHistory()]);
}

syncButton.addEventListener('click', async () => {
  syncButton.disabled = true;
  setStatus('Syncing...', '');
  try {
    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? 'Sync failed');
    setStatus(`Sync complete: ${body.endpointsChecked} endpoint(s) checked, ${body.notFoundCount} Not Found.`, 'ok');
  } catch (error) {
    setStatus(`Sync failed: ${error.message}`, 'error');
  } finally {
    syncButton.disabled = false;
    await refresh();
  }
});

refresh();
