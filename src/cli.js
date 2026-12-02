#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { checkDocumentQuality } from './quality.js';
import { SyncError } from './errors.js';
import { syncDocs } from './sync.js';

/** Fixed message for an unknown option: at most the option name, never a value typed after '='. */
function unknownOptionMessage(text) {
  const name = /Unknown option '(-{1,2}[^'=\s]*)/.exec(text)?.[1];
  return name ? `unknown option ${name}` : 'unknown option';
}

function main(argv) {
  try {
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
    if (!values['verify-only']) syncDocs(source, values.out, { root: values.root });
    const report = checkDocumentQuality(source, values.out, { root: values.root });
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return 0;
  } catch (error) {
    if (error instanceof SyncError) {
      process.stderr.write(`error: ${error.message}\n`);
      return 1;
    }
    process.stderr.write(`error: ${error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' ? unknownOptionMessage(error.message) : 'unexpected failure'}\n`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
