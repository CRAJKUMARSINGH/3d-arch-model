#!/usr/bin/env node
// Bundle the wide-band PCM render as a release asset. The committed μ-law set
// stays the checkout default; this builds the higher-quality audio in a scratch
// directory so the 19 lesson tracks and 4 walkthroughs can be published with
// `gh release upload` instead of living in git.
import { mkdirSync, writeFileSync, readFileSync, rmSync, statSync, readdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { zip } from '../server/lib/zip.js';

const root = process.cwd();
const renderScript = fileURLToPath(new URL('./render-audio.js', import.meta.url));
const stage = join(root, '.audio-hq');
const bundle = join(root, 'audio-hq.zip');

// The renderer reads skills/narration and writes ./audio beside it, so stage a
// mirror and let it write the wide-band render there rather than over the μ-law set.
rmSync(stage, { recursive: true, force: true });
mkdirSync(join(stage, 'skills', 'narration'), { recursive: true });
for (const file of ['lessons.md', 'walkthrough.md']) {
  copyFileSync(join(root, 'skills', 'narration', file), join(stage, 'skills', 'narration', file));
}
execFileSync(process.execPath, [renderScript, '--pcm'], { cwd: stage, stdio: 'inherit' });

// Collect the staged render as `audio/…` entries and zip it.
const files = [];
const walk = (dir, prefix = '') => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) walk(join(dir, entry.name), `${prefix}${entry.name}/`);
    else files.push({ name: `audio/${prefix}${entry.name}`, data: readFileSync(join(dir, entry.name)) });
  }
};
walk(join(stage, 'audio'));
writeFileSync(bundle, zip(files));
rmSync(stage, { recursive: true, force: true });

console.log(`\naudio-hq.zip  ${files.length} files  ${(statSync(bundle).size / 1e6).toFixed(1)} MB`);

const uploadAt = process.argv.indexOf('--upload');
const tag = uploadAt >= 0 ? process.argv[uploadAt + 1] : null;
if (tag) {
  execFileSync('gh', ['release', 'upload', tag, bundle, '--clobber'], { stdio: 'inherit' });
} else {
  console.log('publish with:  gh release upload <tag> audio-hq.zip');
}
