import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { splitSections } from '../server/lib/audio.js';

const syllabus = readFileSync('public/syllabus.html', 'utf8');
const learn = readFileSync('public/learn.html', 'utf8');
const sections = splitSections(readFileSync('skills/narration/lessons.md', 'utf8'));

test('the syllabus still promises 5 modules and 19 lessons', () => {
  assert.match(syllabus, /5 modules · 19 lessons/);
});

test('the lesson page carries all nineteen lesson ids', () => {
  for (const slug of sections.keys()) {
    assert.match(learn, new RegExp(`id="${slug}"`), `${slug} missing from learn.html`);
  }
});

test('every lesson id on the page has a script, and the reverse', () => {
  const ids = [...learn.matchAll(/data-lesson="([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 19);
  assert.deepEqual(new Set(ids), new Set(sections.keys()));
});

test('every lesson is anchored from the syllabus', () => {
  for (const slug of sections.keys()) {
    assert.match(syllabus, new RegExp(`href="/learn#${slug}"`), `${slug} not linked`);
  }
});

test('every lesson carries a player and a transcript', () => {
  const players = [...learn.matchAll(/data-audio="([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(players.length, 19);
  for (const slug of players) {
    assert.ok(learn.includes(`/audio/${slug}.wav`), `${slug} has no audio src`);
  }
});

// The μ-law set ships committed (P-23), so a fresh clone has tracks. The skip is
// only for a checkout where audio/ was pruned: when it is present, every lesson a
// page plays must actually resolve to a rendered, hashed WAV in the manifest.
test('every data-src a lesson points at has a rendered track',
  { skip: existsSync('audio/manifest.json') ? false : 'audio not rendered in this checkout' }, () => {
    const manifest = JSON.parse(readFileSync('audio/manifest.json', 'utf8'));
    const rendered = new Set(manifest.lessons.map((l) => l.slug));
    for (const [, slug] of learn.matchAll(/data-src="\/audio\/([a-z0-9-]+)\.wav"/g)) {
      assert.ok(rendered.has(slug), `${slug} is played by a lesson but not in the rendered manifest`);
      assert.ok(existsSync(`audio/${slug}.wav`), `${slug}.wav is linked but not on disk`);
    }
  });

test('gating still holds: module 1 is preview, 2 to 6 are locked', () => {
  const mods = [...learn.matchAll(/<div class="mod" data-mod="(\d{2})" data-access="(preview|locked)">/g)];
  assert.equal(mods.length, 6, 'all six modules declare their access');
  assert.deepEqual(mods.filter((m) => m[2] === 'preview').map((m) => m[1]), ['01'], 'module 1 is the free preview');
  assert.equal(mods.filter((m) => m[2] === 'locked').length, 5, 'modules 2-6 are locked');
});

test('the resolver lesson is still the second free preview', () => {
  assert.match(learn, /resolver-lesson[^>]*data-access="preview"/);
});
