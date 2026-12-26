#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raw = process.argv[2];
const version = (raw ?? '').replace(/^v/, '');
const git = (args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

if (git(['status', '--porcelain'])) {
  console.error('✗ working tree is dirty — commit or stash first');
  process.exit(1);
}

execFileSync(process.execPath, [fileURLToPath(new URL('./tag-check.js', import.meta.url)), version], {
  stdio: 'inherit',
});

const subject = git(['log', '-1', '--pretty=%s']);
git(['tag', '-a', `v${version}`, '-m', `v${version} — ${subject}`]);
console.log(`✓ tagged v${version} (annotated). Push it with: git push origin v${version}`);
