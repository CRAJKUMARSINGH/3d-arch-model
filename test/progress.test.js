import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createProgressStore } from '../server/lib/progress.js';
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('an unknown reference reads as the empty record', () => {
  const s = createProgressStore();
  assert.deepEqual(s.get('AEF-0001'), { completed: [], audioPos: {}, lastSeen: null });
});

test('reading an unknown reference does not create it on disk', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
  createProgressStore({ file }).get('AEF-0001');
  assert.ok(!existsSync(file), 'a read must not write');
});

test('completion is deduped and stamped', () => {
  const s = createProgressStore();
  s.complete('AEF-0001', '01');
  s.complete('AEF-0001', '01');
  const p = s.complete('AEF-0001', '02');
  assert.deepEqual(p.completed, ['01', '02']);
  assert.ok(!Number.isNaN(Date.parse(p.lastSeen)), 'lastSeen must be an ISO date');
});

test('audio positions are stored per lesson and junk is refused', () => {
  const s = createProgressStore();
  s.setAudioPos('AEF-0001', '2-1-plate-to-rooms', 12.5);
  s.setAudioPos('AEF-0001', 'bad', -3);
  const p = s.get('AEF-0001');
  assert.equal(p.audioPos['2-1-plate-to-rooms'], 12.5);
  assert.equal('bad' in p.audioPos, false, 'a negative position must not be stored');
});

test('progress survives a restart when the store has a file', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
  const first = createProgressStore({ file });
  first.complete('AEF-0001', '01');
  first.setAudioPos('AEF-0001', '1-1-install-and-first-run', 9);

  const second = createProgressStore({ file });
  const p = second.get('AEF-0001');
  assert.deepEqual(p.completed, ['01']);
  assert.equal(p.audioPos['1-1-install-and-first-run'], 9);
  // A learner who enrolled but not returned still reads as the empty record.
  assert.deepEqual(second.get('AEF-0002'), { completed: [], audioPos: {}, lastSeen: null });
});

test('the server wires the learner-progress routes', () => {
  const server = read('server/index.js');
  for (const route of ["'/progress/:ref'", "'/progress/:ref/complete'", "'/progress/:ref/audio'"]) {
    assert.ok(server.includes(route), `server is missing route ${route}`);
  }
  assert.ok(server.includes('createProgressStore'), 'the progress store is not created');
});

test('the lesson page mirrors completion to those routes when unlocked', () => {
  const page = read('public/learn.html');
  assert.match(page, /\/progress\/\$\{unlockedRef\}\/complete/);
  assert.match(page, /fetch\(`\/progress\/\$\{ref\}`\)/);
  assert.match(page, /if \(b\.checked\) pushComplete\(b\.dataset\.done\)/);
});
