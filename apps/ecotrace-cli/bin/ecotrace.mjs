#!/usr/bin/env node
/**
 * Launcher for the `ecotrace` command (installed with `npm link` from the repo root).
 * Registers the repo's own tsx loader in this process and imports the TypeScript CLI,
 * so there is no build step, no extra dependency and no child process.
 * process.argv is unchanged, so commander sees the same arguments as `npm run cli --`.
 */
let register;
try {
  ({ register } = await import('tsx/esm/api'));
} catch {
  console.error('[ERROR] tsx is not installed. Run "npm install" in the ecotrace-cli repository first.');
  process.exit(1);
}

register();
await import('./ecotrace.ts');
