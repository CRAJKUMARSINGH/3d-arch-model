import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  splitSections, encodeWav, decodeWav, renderScript, secondsOf, sha256, cuesFor, assertCues,
  loadOverrides, resample, encodeMulawWav, toFloat
} from '../server/lib/audio.js';
import { encodeSample, decodeSample, encode as mulawEncode, decode as mulawDecode } from '../server/lib/mulaw.js';
import { synthesise, estimateSeconds } from '../server/lib/speech.js';
import { buildPath } from '../server/lib/walkthrough.js';
import { get as getFixture } from '../server/lib/fixtures/index.js';

const renderScriptPath = fileURLToPath(new URL('../scripts/render-audio.js', import.meta.url));

const md = readFileSync('skills/narration/lessons.md', 'utf8');
const sections = splitSections(md);

test('every lesson section has a script', () => {
  assert.equal(sections.size, 19);
  for (const [slug, text] of sections) assert.ok(text.length > 80, `${slug} is too thin`);
});

test('a section slug is kebab-case and unique', () => {
  const seen = new Set();
  for (const slug of sections.keys()) {
    assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(!seen.has(slug), `${slug} repeats`);
    seen.add(slug);
  }
});

test('synthesis is deterministic and follows the script length', () => {
  const a = synthesise('lower the duct');
  const b = synthesise('lower the duct');
  assert.equal(a.length, b.length);
  assert.ok(a.every((v, i) => v === b[i]));
  assert.ok(synthesise('lower the duct clear of the beam').length > a.length);
});

test('synthesis stays inside full scale', () => {
  for (const v of synthesise('coordination plan level one')) {
    assert.ok(Math.abs(v) <= 1, `${v} clips`);
  }
});

test('the estimate agrees with the render', () => {
  const text = sections.get('5-1-camera-path-from-circulation');
  const rendered = secondsOf(renderScript(text));
  assert.ok(Math.abs(rendered - estimateSeconds(text)) < 0.05, `${rendered} vs ${estimateSeconds(text)}`);
});

test('μ-law round-trips within its quantisation step', () => {
  for (const v of [-1, -0.5, -0.01, 0, 0.01, 0.5, 0.99]) {
    const back = decodeSample(encodeSample(Math.round(v * 32767))) / 32767;
    assert.ok(Math.abs(back - v) < 0.02, `${v} drifted to ${back}`);
  }
});

test('μ-law clips rather than wrapping', () => {
  const loud = mulawDecode(mulawEncode(new Float32Array([4, -4])));
  assert.ok(Math.abs(loud[0]) > 0.9 && loud[0] > 0);
  assert.ok(loud[1] < 0);
});

test('a μ-law WAV decodes, carries its fact chunk and is under two thirds the PCM size', () => {
  const samples = new Float32Array(800);
  const slim = encodeMulawWav(samples, 8000);
  const fat = encodeWav(samples, 8000);
  assert.ok(slim.length < fat.length * 0.6, `${slim.length} vs ${fat.length}`);
  const back = decodeWav(slim);
  assert.equal(back.codec, 'mulaw');
  assert.equal(back.rate, 8000);
  assert.equal(back.samples, 800);
  assert.ok(slim.includes('fact'), 'fact chunk missing');
});

test('the default render is μ-law at 8 kHz', () => {
  const back = decodeWav(renderScript('lower the duct'));
  assert.equal(back.codec, 'mulaw');
  assert.equal(back.rate, 8000);
});

test('the pcm escape hatch still writes 22 050 Hz 16-bit', () => {
  const back = decodeWav(renderScript('lower the duct', { pcm: true }));
  assert.equal(back.codec, 'pcm');
  assert.equal(back.rate, 22050);
});

test('resampling lands on the target rate and keeps the length honest', () => {
  const out = resample(new Float32Array(22050), 22050, 8000);
  assert.equal(out.length, 8000);
});

test('the rendered walkthrough stays audible after μ-law', () => {
  const wav = renderScript(sections.get('5-1-camera-path-from-circulation'));
  const peak = toFloat(wav).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak > 0.1, `peak ${peak} — the render went quiet`);
});

test('the renderer writes one WAV per lesson and a hashed manifest', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aec-audio-'));
  mkdirSync(join(dir, 'skills', 'narration'), { recursive: true });
  writeFileSync(join(dir, 'skills', 'narration', 'lessons.md'), md);
  writeFileSync(join(dir, 'skills', 'narration', 'walkthrough.md'), readFileSync('skills/narration/walkthrough.md'));
  execFileSync(process.execPath, [renderScriptPath], { cwd: dir, stdio: 'pipe' });

  const manifest = JSON.parse(readFileSync(join(dir, 'audio/manifest.json'), 'utf8'));
  assert.equal(manifest.rendered, 'offline');
  assert.equal(manifest.lessons.length, 19);
  for (const entry of manifest.lessons) {
    const wav = readFileSync(join(dir, 'audio', `${entry.slug}.wav`));
    assert.equal(sha256(wav), entry.sha256, `${entry.slug} hash`);
    assert.ok(entry.seconds > 1, `${entry.slug} is too short`);
    assert.ok(Array.isArray(entry.chapters) && entry.chapters.length >= 1, `${entry.slug} has no chapters`);
    decodeWav(wav);
  }
  assert.ok(manifest.walkthrough.demo && manifest.walkthrough.clinic && manifest.walkthrough.mall,
    'the manifest must carry one cued walkthrough per fixture');
  for (const walk of Object.values(manifest.walkthrough)) {
    assert.ok(walk.cues.length >= 2 && walk.seconds > 1, 'each walkthrough is cued and audible');
  }
});

test('cues sit on the dwells, in order, inside the walk', () => {
  const plan = getFixture('clinic');
  const walk = buildPath(plan);
  const overrides = loadOverrides('skills/narration/walkthrough.md');
  const cues = cuesFor(walk, overrides);
  assertCues(cues, walk.durationS);
  assert.equal(cues.length, walk.dwells.length);
});

test('a backwards or overlong cue is refused', () => {
  assert.throws(() => assertCues([{ at: 5, text: 'a' }, { at: 2, text: 'b' }], 30), /backwards/);
  assert.throws(() => assertCues([{ at: 40, text: 'a' }], 30), /past/);
  assert.throws(() => assertCues([{ at: 1, text: '' }], 30), /no line/);
});
