#!/usr/bin/env node
// Course smoke: one command for the three gates a course change must pass —
// the test suite, the determinism compare, and the committed-audio guard.
// Pure convenience over `npm test`, `npm run compare`, `npm run audio:commit-check`.
import { execFileSync } from 'node:child_process';

// npm is a shell script on POSIX and npm.cmd on Windows. Node refuses to spawn
// a .cmd without a shell, so shell out on Windows only (same as release-check).
const NPM = 'npm';
const SHELL = process.platform === 'win32';

const steps = [
  ['test'],
  ['run', 'compare'],
  ['run', 'audio:commit-check'],
];

let failed = 0;
for (const args of steps) {
  const label = `npm ${args.join(' ')}`;
  try {
    execFileSync(NPM, args, { stdio: 'inherit', shell: SHELL });
    console.log(`✓ ${label}`);
  } catch {
    console.error(`✗ ${label}`);
    failed += 1;
  }
}

if (failed) {
  console.error(`course smoke failed ${failed} of ${steps.length} gates`);
  process.exit(1);
}
console.log(`course smoke OK: ${steps.length} gates passed`);

