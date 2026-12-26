#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const fail = (msg) => { console.error(`✗ ${msg}`); process.exitCode = 1; };
const ok = (msg) => console.log(`✓ ${msg}`);

// npm is a shell script on POSIX and npm.cmd on Windows. Node refuses to spawn
// a .cmd without a shell, so the check shells out on Windows only.
const NPM = 'npm';
const SHELL = process.platform === 'win32';

const run = (cmd, args) => {
  try { execFileSync(cmd, args, { stdio: 'inherit', shell: SHELL }); ok(`${cmd} ${args.join(' ')}`); }
  catch { fail(`${cmd} ${args.join(' ')}`); }
};

// The README's Limits bullets are canonical. The release entry must mirror them
// one line each, in order, so a boundary can only leave the list by being struck.
const limits = (text) => [...text.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]);
const entryFor = (changelog, version) => {
  const at = changelog.indexOf(`## [${version}]`);
  if (at < 0) return null;
  const next = changelog.indexOf('\n## [', at + 1);
  return changelog.slice(at, next < 0 ? undefined : next);
};

const readme = limits(read('README.md'));
const version = JSON.parse(read('package.json')).version;
const entry = entryFor(read('CHANGELOG.md'), version);

if (!readme.length) fail('README has no Limits bullets to check against');
if (!entry) fail(`CHANGELOG has no entry for ${version}`);
else {
  const block = /### Limits\n([\s\S]*?)(?=\n### |\n## |$)/.exec(entry)?.[1] ?? '';
  const lines = block.split('\n').filter((l) => /^\d+\. /.test(l));
  if (lines.length !== readme.length) fail(`Limits has ${lines.length} lines, README has ${readme.length}`);
  readme.forEach((limit, i) => {
    const line = lines[i] ?? '';
    if (!line.includes(limit)) fail(`limit ${i + 1} drifted: expected "${limit}"`);
    if (/~~/.test(line) && !/— (lifted|closed) here/.test(line)) fail(`struck limit ${i + 1} does not name its lifter`);
  });
  if (!process.exitCode) ok('Limits parity');
}

const pkg = JSON.parse(read('package.json'));
const changelogVersion = /^## \[([\d.]+)\]/m.exec(read('CHANGELOG.md'))?.[1];
if (changelogVersion !== pkg.version) fail(`package.json ${pkg.version} vs changelog ${changelogVersion}`);

run(NPM, ['test']);
run(NPM, ['run', 'compare']);
try {
  const pack = execFileSync(NPM, ['pack', '--dry-run', '--json'], { encoding: 'utf8', shell: SHELL });
  for (const bad of ['runs/', 'audio/', 'CODE JUNCTION/', 'compare-history.json']) {
    if (pack.includes(bad)) fail(`packed: ${bad}`);
  }
  ok('pack contents');
} catch { fail('npm pack --dry-run'); }
