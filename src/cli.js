#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { checkDocumentQuality } from './quality.js';
import { SyncError } from './errors.js';
import { syncDocs } from './sync.js';

function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'docs/API.md' },
      root: { type: 'string', default: '.' },
      'verify-only': { type: 'boolean', default: false },
    },
  });
  const source = positionals[0] ?? 'sources/billing-api.json';
  try {
    if (!values['verify-only']) syncDocs(source, values.out, { root: values.root });
    const report = checkDocumentQuality(source, values.out, { root: values.root });
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return 0;
  } catch (error) {
    if (error instanceof SyncError) {
      process.stderr.write(`error: ${error.message}\n`);
      return 1;
    }
    process.stderr.write(`error: ${error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' ? error.message : 'unexpected failure'}\n`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
