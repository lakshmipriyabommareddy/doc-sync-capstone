export const NOT_FOUND = 'Not Found';

const DESCRIPTIVE_AUTH =
  /^bearer\s+(?:token|auth(?:entication)?)\s+(?:is\s+)?(?:required|needed|optional|none)\.?$/i;

const KEY_WORDS = 'api[_ -]?key|access[_ -]?token|client[_ -]?secret|password|secret|credential';

const SECRET_PATTERNS = [
  new RegExp(`\\b(?:${KEY_WORDS})\\s*[:=]\\s*\\S+`, 'i'),
  new RegExp(`\\b(?:${KEY_WORDS})\\b`, 'i'),
  /\bbearer\s+\S+/i,
  /\b[Bb][Aa][Ss][Ii][Cc]\s+(?=[A-Za-z0-9+/]*(?:[0-9+/]|[A-Z][a-z0-9+/]*[A-Z]))[A-Za-z0-9+/]{8,}={0,2}/,
  /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/,
  /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{8,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{6,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{8,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{6,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

export function isEmpty(value) {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

export function containsSecret(value) {
  const text = typeof value === 'string' ? value : String(value);
  if (DESCRIPTIVE_AUTH.test(text.trim())) return false;
  return SECRET_PATTERNS.some((pattern) => pattern.test(text));
}

/** The single place where a source value becomes document text. */
export function displayValue(value) {
  if (typeof value !== 'string' || isEmpty(value) || containsSecret(value)) return NOT_FOUND;
  return value.trim().replace(/\r|\n/g, ' ');
}
