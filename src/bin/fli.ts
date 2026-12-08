#!/usr/bin/env node
import { runFli } from '../fli-cli.js';

// `fli flistudio help | head`: the reader went away, which is not an error.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') process.exit(0);
  throw error;
});
// exitCode, never process.exit(): a piped stdout is written out in full first.
process.exitCode = await runFli(process.argv.slice(2));
