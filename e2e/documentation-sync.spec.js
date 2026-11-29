import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { E2E_ROOT } from './start-server.mjs';

const sourceFile = path.join(E2E_ROOT, 'sources', 'billing-api.json');
const original = fs.readFileSync(new URL('../sources/billing-api.json', import.meta.url), 'utf8');

test.afterEach(() => fs.writeFileSync(sourceFile, original));

test.describe('Documentation Sync Console', () => {
  test('Scenario: Not Found cells are highlighted', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('endpoints-table').locator('tbody tr');
    await expect(rows).toHaveCount(2);
    const owner = rows.nth(1).locator('td').nth(4);
    await expect(owner).toHaveText('Not Found');
    await expect(owner).toHaveClass(/nf/);
  });

  test('Scenario: Maintainer syncs from the web console', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('sync-button').click();
    await expect(page.getByTestId('status')).toHaveText('Sync complete: 2 endpoint(s) checked, 1 Not Found.');
    await expect(page.getByTestId('history-table').locator('tbody tr').first()).toContainText('ok');
    await expect(page.getByTestId('preview')).toContainText('# Billing API');
    const written = fs.readFileSync(path.join(E2E_ROOT, 'docs', 'API.md'), 'utf8');
    expect(written).toContain('- **Owner:** Not Found');
  });

  test('Scenario: Invalid source shows an error and is logged', async ({ page }) => {
    fs.writeFileSync(sourceFile, 'password=hunter2 {');
    await page.goto('/');
    await page.getByTestId('sync-button').click();
    await expect(page.getByTestId('status')).toContainText('Sync failed: Source is not valid JSON');
    await expect(page.getByTestId('history-table').locator('tbody tr').first()).toContainText('error');
    await expect(page.getByTestId('endpoints-error')).toHaveText('Source is not valid JSON');
    await expect(page.locator('body')).not.toContainText('hunter2');
  });

  test('Scenario: Not Found summary badge for the default source', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('not-found-badge')).toHaveText('1 field Not Found');
  });

  test('Scenario: Badge shows zero when every field is present', async ({ page }) => {
    fs.writeFileSync(sourceFile, JSON.stringify({ endpoints: [{ method: 'GET', path: '/a', summary: 's', auth: 'Bearer token required', owner: 'team' }] }));
    await page.goto('/');
    await expect(page.getByTestId('not-found-badge')).toHaveText('0 fields Not Found');
  });

  test('Scenario: Badge counts every Not Found field, including redacted secrets', async ({ page }) => {
    fs.writeFileSync(
      sourceFile,
      JSON.stringify({ endpoints: [{ method: 'GET', path: '/a', summary: '', auth: 'Bearer abc.def.ghi', owner: null }] }),
    );
    await page.goto('/');
    await expect(page.getByTestId('not-found-badge')).toHaveText('3 fields Not Found');
    await expect(page.locator('body')).not.toContainText('abc.def.ghi');
  });

  test('Scenario: Badge follows the table after a sync', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('not-found-badge')).toHaveText('1 field Not Found');
    fs.writeFileSync(sourceFile, JSON.stringify({ endpoints: [{ method: 'GET', path: '/a', summary: 's', auth: 'Bearer token required', owner: 'team' }] }));
    await page.getByTestId('sync-button').click();
    await expect(page.getByTestId('not-found-badge')).toHaveText('0 fields Not Found');
  });

  test('Scenario: Badge never shows a number when the endpoints cannot be read', async ({ page }) => {
    fs.writeFileSync(sourceFile, 'not json');
    await page.goto('/');
    const badge = page.getByTestId('not-found-badge');
    await expect(badge).toHaveText('Not Found count unavailable');
    await expect(badge).toHaveAttribute('data-state', 'error');
  });

  test('Scenario: Source content is rendered as text, not HTML', async ({ page }) => {
    fs.writeFileSync(
      sourceFile,
      JSON.stringify({
        endpoints: [{ method: 'GET', path: '/x', summary: '<img src=x onerror="window.__xss=1">', auth: 'Bearer token required', owner: 'team' }],
      }),
    );
    await page.goto('/');
    await expect(page.getByTestId('endpoints-table')).toContainText('<img src=x onerror="window.__xss=1">');
    expect(await page.locator('img').count()).toBe(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  });

  test('Scenario: Cross-site sync requests are refused', async ({ request }) => {
    const response = await request.post('/api/sync', { headers: { Origin: 'http://evil.example' }, data: {} });
    expect(response.status()).toBe(403);
    const wrongType = await request.post('/api/sync', { headers: { 'Content-Type': 'text/plain' }, data: '{}' });
    expect(wrongType.status()).toBe(415);
  });

  test('Scenario: security headers are present', async ({ request }) => {
    const response = await request.get('/');
    expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
  });
});
