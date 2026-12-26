import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitSentences, splitSections, renderChapters, secondsOf } from '../server/lib/audio.js';
import { keyAction, chapterAt, resumeDecision, makeStore } from '../public/audio-progress.js';

const sections = splitSections(readFileSync('skills/narration/lessons.md', 'utf8'));
const script = sections.get('3-3-door-schedules-and-swings');

test('a script splits into sentences', () => {
  const parts = splitSentences('A door rates off both rooms and takes the stricter side. It keeps the leaf swing clear of any furniture. Furniture under a swing is never emitted at all.');
  assert.equal(parts.length, 3);
});

test('chapters are capped and each is worth hearing', () => {
  const many = splitSentences(Array.from({ length: 30 }, (_, i) => `Sentence number ${i} runs on a while.`).join(' '));
  assert.ok(many.length <= 12, `${many.length} chapters`);
  assert.ok(many.every((s) => s.length >= 40), 'every chapter must clear the 40-character floor');
});

test('chapter offsets are real, monotonic and inside the audio', () => {
  const { wav, chapters, seconds } = renderChapters(script);
  assert.equal(chapters[0].at, 0);
  for (let i = 1; i < chapters.length; i++) assert.ok(chapters[i].at > chapters[i - 1].at);
  assert.ok(chapters.at(-1).at < seconds);
  assert.ok(secondsOf(wav) >= seconds - 0.1);
});

test('every chapter carries a title and lands on a sentence', () => {
  const { chapters } = renderChapters(script);
  const sentences = splitSentences(script);
  assert.equal(chapters.length, sentences.length);
  for (const c of chapters) assert.ok(c.title.length > 5, c.title);
});

test('an empty script is refused', () => {
  assert.throws(() => renderChapters('   '), /no sentences/);
});

test('every lesson renders at least one chapter', () => {
  for (const [slug, text] of sections) assert.ok(renderChapters(text).chapters.length >= 1, slug);
});

test('chapterAt finds the covering chapter', () => {
  const chapters = [{ at: 0 }, { at: 5 }, { at: 11 }];
  assert.equal(chapterAt(chapters, 0), 0);
  assert.equal(chapterAt(chapters, 6), 1);
  assert.equal(chapterAt(chapters, 99), 2);
});

test('keys map to actions, and chapter keys need chapters', () => {
  assert.deepEqual(keyAction(' '), { type: 'toggle' });
  assert.deepEqual(keyAction('ArrowRight'), { type: 'skip', value: 5 });
  assert.equal(keyAction(']'), null);
  assert.deepEqual(keyAction(']', { chapters: 2 }), { type: 'chapter', value: 1 });
  assert.equal(keyAction('q'), null);
});

test('resume is offered only in the middle of a lesson', () => {
  assert.equal(resumeDecision({ at: 2, done: false }, 60), null);
  assert.equal(resumeDecision({ at: 20, done: false }, 60), 'resume');
  assert.equal(resumeDecision({ at: 58, done: false }, 60), 'restart');
  assert.equal(resumeDecision({ at: 20, done: true }, 60), null);
  assert.equal(resumeDecision(null, 60), null);
});

test('a script change resets saved progress', () => {
  const bag = new Map();
  const store = makeStore({ getItem: (k) => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v) });
  store.write('4-1', 'aaa', 12.34);
  assert.equal(store.read('4-1', 'aaa').at, 12.3);
  assert.equal(store.read('4-1', 'bbb'), null);
});

test('export merges without disturbing the module shape', () => {
  const bag = new Map();
  const store = makeStore({ getItem: (k) => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v) });
  store.write('4-1', 'aaa', 9);
  const merged = store.merge({ app: 'aecforge', modules: [{ id: 'm1', done: true }] });
  assert.equal(merged.app, 'aecforge');
  assert.equal(merged.modules.length, 1);
  assert.ok(merged.audio['4-1']);
});
