import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../server/pipeline.js';
import { detect } from '../server/lib/clash.js';
import { levelsOf } from '../server/lib/plan.js';
import { levelLabel, levelElevation, clampLevel } from '../server/lib/model.js';
import { buildPath } from '../server/lib/walkthrough.js';
import { get as getFixture } from '../server/lib/fixtures/index.js';

const svc = (id, x, z, level = 0) => ({
  id, discipline: 'MEPA', type: 'duct', level,
  aabb: { x, y: 0, z, w: 600, d: 600, h: 300 }
});

const host = (id, x, z, level = 0) => ({
  id, discipline: 'STRA', type: 'beam', level,
  aabb: { x, y: 0, z, w: 4000, d: 600, h: 600 }
});

test('a storey index lifts the plate by whole storey heights', () => {
  assert.equal(levelElevation(0), 0);
  assert.equal(levelElevation(1), 3600);
  assert.equal(levelElevation(2), 7200);
  assert.equal(clampLevel(-3), 0);
  assert.equal(clampLevel(1.6), 2);
});

test('the level label names one storey or the span of a stack', () => {
  assert.equal(levelLabel([0]), '01');
  assert.equal(levelLabel([0, 1]), '01–02');
  assert.equal(levelLabel([1, 0, 1]), '01–02');
  assert.equal(levelLabel([2]), '03');
  assert.equal(levelLabel([]), '01');
});

test('the stack fixture reads as two storeys over one footprint', () => {
  const plan = getFixture('stack');
  assert.deepEqual(levelsOf(plan), [0, 1]);
  assert.equal(plan.id, 'STACK-01');

  const byLevel = new Map();
  for (const r of plan.rooms) {
    const lv = r.level ?? 0;
    byLevel.set(lv, (byLevel.get(lv) ?? 0) + 1);
  }
  assert.ok(byLevel.get(0) > 0 && byLevel.get(1) > 0, 'both storeys must be populated');
});

test('a clash is not reported across a slab', () => {
  // Same footprint, different storeys, overlapping in plan — not a clash.
  assert.equal(detect([svc('M1', 0, 3000, 0), host('S1', 0, 3000, 1)]).length, 0);

  // Same storey, overlapping — a clash, stamped with its storey.
  const same = detect([svc('M1', 0, 3000, 0), host('S1', 0, 3000, 0)]);
  assert.equal(same.length, 1);
  assert.equal(same[0].level, 0);
});

test('the walk lifts the camera a full storey between floors', () => {
  const walk = buildPath(getFixture('stack'));
  const eye = (lv) => walk.dwells.find((d) => d.level === lv)?.z;
  assert.ok(eye(0) > 0, 'the ground-floor camera reads an eye height');
  assert.ok(eye(1) > eye(0), 'the first-floor camera sits above the ground floor');
  assert.deepEqual(walk.manifest.levels, [0, 1]);
});

test('a stack runs the whole pipeline and every sheet names its storeys', async () => {
  let done = null;
  await runPipeline(getFixture('stack'), (t, d) => { if (t === 'done') done = d; });

  for (const key of ['archA', 'archB', 'strA', 'strB', 'mepA', 'mepB']) {
    assert.ok(done.model.counts[key] > 0, `${key} produced nothing`);
  }

  const levels = new Set(done.model.elements.map((e) => e.level ?? 0));
  assert.deepEqual([...levels].sort((a, b) => a - b), [0, 1], 'elements sit on both storeys');

  assert.equal(done.sheets.length, 10);
  const coord = done.sheets.find((s) => s.no === 'C-001');
  assert.match(coord.title, /LEVEL 01–02/, coord.title);
  const boq = done.sheets.find((s) => s.no === 'Q-401');
  assert.match(boq.title, /01–02/, boq.title);

  assert.equal(done.resolved + done.open + done.reverted, done.clashes);
  for (const c of done.clashesList) assert.ok(c.level === 0 || c.level === 1);
});
