import assert from 'node:assert/strict';
import test from 'node:test';
import { containsSecret, displayValue, NOT_FOUND } from '../src/redact.js';

test('missing values become Not Found', () => {
  for (const value of [undefined, null, '', '   ', 42, {}, []]) assert.equal(displayValue(value), NOT_FOUND);
});

test('descriptive auth text is kept (D4)', () => {
  for (const text of ['Bearer token required', 'bearer token needed', 'Bearer authentication required.', 'Bearer token is optional']) {
    assert.equal(displayValue(text), text);
  }
});

test('secrets are never displayed (D4)', () => {
  const secrets = [
    'Bearer abc123def456',
    'Bearer token abc123def456',
    'Basic dXNlcjpwYXNzd29yZA==',
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl',
    'api_key=abcd1234',
    'password: hunter2',
    'sk_live_abcdefghijklmnop',
    'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'AKIAABCDEFGHIJKLMNOP',
    '-----BEGIN PRIVATE KEY-----',
  ];
  for (const secret of secrets) {
    assert.ok(containsSecret(secret), `should detect: ${secret}`);
    assert.equal(displayValue(secret), NOT_FOUND);
  }
});

test('newlines are flattened', () => {
  assert.equal(displayValue('a\nb'), 'a b');
});
