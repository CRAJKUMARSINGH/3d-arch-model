#!/usr/bin/env node
// Render lesson and walkthrough audio. μ-law by default; --pcm keeps raw samples;
// --tts uses a provider. Walkthroughs are rendered per fixture because the captions
// come off the walk.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { splitSections, renderChapters, sha256, secondsOf, cuesFor, loadOverrides } from '../server/lib/audio.js';
import { list, get } from '../server/lib/fixtures/index.js';
import { buildPath } from '../server/lib/walkthrough.js';

const root = process.cwd();
const out = `${root}/audio`;
const pcm = process.argv.includes('--pcm');
const useTts = process.argv.includes('--tts');

async function speak(text) {
  if (!useTts) return renderChapters(text, { pcm }).wav;
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('--tts needs OPENAI_API_KEY');
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: 'alloy', input: text, response_format: 'wav' })
  });
  if (!res.ok) throw new Error(`tts ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

const sections = splitSections(readFileSync(`${root}/skills/narration/lessons.md`, 'utf8'));
mkdirSync(`${out}/walkthrough`, { recursive: true });

const lessons = [];
for (const [slug, text] of sections) {
  if (!text) throw new Error(`${slug} has no script`);
  const { wav, chapters } = renderChapters(text, { pcm });
  writeFileSync(`${out}/${slug}.wav`, wav);
  lessons.push({ slug, seconds: secondsOf(wav), bytes: wav.length, sha256: sha256(wav), chapters });
  console.log(`${slug}  ${lessons.at(-1).seconds}s  ${lessons.at(-1).bytes}B`);
}

// The walkthrough: build the real walk from the plate, caption it, then read the captions.
const overrides = loadOverrides(`${root}/skills/narration/walkthrough.md`);
const walks = {};
for (const { id } of list()) {
  const walk = buildPath(get(id));
  const cues = cuesFor(walk, overrides);
  const wav = await speak(cues.map((c) => c.text).join(' '));
  writeFileSync(`${out}/walkthrough/${id}.wav`, wav);
  walks[id] = { seconds: secondsOf(wav), bytes: wav.length, sha256: sha256(wav), cues };
  console.log(`walkthrough/${id}  ${walks[id].seconds}s  ${cues.length} cues`);
}

writeFileSync(
  `${out}/manifest.json`,
  JSON.stringify({
    rendered: useTts ? 'provider' : 'offline',
    codec: pcm || useTts ? 'pcm' : 'mulaw',
    lessons,
    walkthrough: walks
  }, null, 2) + '\n'
);
console.log(`\n${lessons.length} lessons, ${Object.keys(walks).length} walkthroughs`);
