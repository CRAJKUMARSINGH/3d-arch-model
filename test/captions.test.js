import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionsFor, parseOverrides } from '../server/lib/captions.js';
import { cuesFor, loadOverrides } from '../server/lib/audio.js';
import { buildPath } from '../server/lib/walkthrough.js';
import { list as listFixtures, get as getFixture } from '../server/lib/fixtures/index.js';

const walk = (programs) => ({
  durationS: 40,
  dwells: programs.map((program, i) => ({ at: i * 4, program })),
  waypoints: programs.map((_, i) => ({ x: i * 1000, y: 0 }))
});

test('every waypoint gets a line, and none is empty', () => {
  const cues = captionsFor(walk(['entry', 'circulation', 'office', 'circulation', 'exit']));
  assert.equal(cues.length, 5);
  for (const cue of cues) assert.ok(cue.text.length > 10, cue.text);
});

test('a line follows the program underfoot', () => {
  const cues = captionsFor(walk(['entry', 'atrium', 'plant', 'exit']));
  assert.match(cues[1].text, /void/);
  assert.match(cues[2].text, /Plant/);
});

test('an override beats the generated line, and * beats the rest', () => {
  const overrides = new Map([['plant', 'Watch the stack here.'], ['*', 'Generic.']]);
  const cues = captionsFor(walk(['entry', 'atrium', 'plant', 'exit']), overrides);
  assert.equal(cues[1].text, 'Generic.');
  assert.equal(cues[2].text, 'Watch the stack here.');
});

test('entry and exit keep their own lines even with * set', () => {
  const cues = captionsFor(walk(['entry', 'office', 'exit']), new Map([['*', 'Generic.']]));
  assert.match(cues[0].text, /entry/);
  assert.match(cues[2].text, /ends here/);
});

test('a turn is called a turn, not a run', () => {
  const cues = captionsFor({
    durationS: 20,
    dwells: [{ at: 0 }, { at: 4 }, { at: 8 }, { at: 12 }],
    waypoints: [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 1000 }, { x: 2000, y: 1000 }]
  });
  assert.match(cues[2].text, /turns/);
});

test('the override file parses and skips its comments', () => {
  const map = parseOverrides(readFileSync('skills/narration/walkthrough.md', 'utf8'));
  assert.ok(map.has('entry') && map.has('*') && map.has('exit'));
  assert.ok(!map.has('# Walkthrough caption overrides'));
});

test('captions land on the real walk for every fixture', () => {
  const overrides = loadOverrides('skills/narration/walkthrough.md');
  for (const { id } of listFixtures()) {
    const walkthrough = buildPath(getFixture(id));
    const cues = cuesFor(walkthrough, overrides);
    assert.equal(cues.length, walkthrough.dwells.length, id);
    assert.ok(cues.at(-1).at <= walkthrough.durationS, id);
  }
});
