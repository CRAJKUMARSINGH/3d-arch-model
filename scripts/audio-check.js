#!/usr/bin/env node
// Guard the committed audio set. The μ-law render is what ships; this fails if a
// `--pcm`/`--tts` render, or a partial run, was committed by mistake.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { list } from '../server/lib/fixtures/index.js';

const root = process.cwd();
const file = join(root, 'audio', 'manifest.json');
if (!existsSync(file)) {
  console.error('audio/manifest.json is missing — run `npm run audio:render`.');
  process.exit(1);
}

const m = JSON.parse(readFileSync(file, 'utf8'));
const walks = Object.keys(m.walkthrough ?? {});
const problems = [];

if (m.codec !== 'mulaw') problems.push(`codec is ${m.codec}, expected mulaw — did a --pcm/--tts render get committed?`);
if (!Array.isArray(m.lessons) || m.lessons.length < 19) problems.push(`only ${m.lessons?.length ?? 0} lessons, expected 19`);
for (const lesson of m.lessons ?? []) {
  if (!existsSync(join(root, 'audio', `${lesson.slug}.wav`))) problems.push(`missing track ${lesson.slug}.wav`);
}
for (const { id } of list()) {
  if (!walks.includes(id)) problems.push(`missing walkthrough ${id}.wav`);
}

if (problems.length) {
  console.error('audio set check failed:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`audio set OK: ${m.lessons.length} lessons, ${walks.length} walkthroughs, codec ${m.codec}`);
