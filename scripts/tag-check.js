#!/usr/bin/env node
// One check, two callers: `npm run tag` before the tag exists, and the pre-push
// hook before it leaves the machine. A tag cut by hand still has to pass.

import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const version = (process.argv[2] ?? '').replace(/^v/, '');
const bad = [];

if (!/^\d+\.\d+\.\d+$/.test(version)) bad.push('usage: tag-check <version>');

const pkg = JSON.parse(read('package.json')).version;
if (pkg !== version) bad.push(`package.json is ${pkg}, asked to tag ${version}`);

const changelog = read('CHANGELOG.md');
if (!changelog.includes(`## [${version}]`)) bad.push(`CHANGELOG has no entry for ${version}`);
if (/Sign-off pending/.test(changelog.split(`## [${version}]`)[1]?.split('\n## [')[0] ?? '')) {
  bad.push(`${version} is still marked Sign-off pending`);
}

const log = read('creat.md');
const block = new RegExp(`### v${version.replace(/\./g, '\\.')}[\\s\\S]*?(?=\\n### |\\n> \\*\\*Pending|$)`).exec(log)?.[0] ?? '';
if (!block) bad.push(`creat.md has no release block for v${version}`);

for (const key of ['Commit:', 'Suite:', 'Compare:', 'Limits parity:', 'Pack:', 'Fresh clone:', 'Signed:']) {
  if (!block.includes(`- ${key}`)) bad.push(`block is missing ${key}`);
}
if (/second reader — (pending|\*\*pending\*\*)/.test(block)) bad.push('second reader has not signed (checklist step 8)');
if (block && !/^- Signed: author — .+ · second reader — .+/m.test(block)) bad.push('Signed line needs both parties');

if (bad.length) {
  for (const b of bad) console.error(`✗ ${b}`);
  console.error('\nTag refused. See docs/release-checklist.md.');
  process.exit(1);
}

console.log(`✓ ${version} is signed and recorded`);
