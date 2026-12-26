import test from 'node:test';
import assert from 'node:assert/strict';
import { toDxf } from '../server/lib/dxf-out.js';
import { parsePlan, demoPlan } from '../server/lib/plan.js';
import { get as getFixture } from '../server/lib/fixtures/index.js';

const relative = (a, b) => Math.abs(a - b) / Math.max(1, b);

test('the export is a DXF document', () => {
  const text = toDxf(demoPlan());
  assert.match(text, /^0\r?\nSECTION\r?\n2\r?\nHEADER/);
  assert.match(text, /2\r?\nENTITIES/);
  assert.match(text, /\$INSUNITS/);
  assert.ok(text.trimEnd().endsWith('EOF'), 'a DXF ends with an EOF marker');
});

// Week 2 gate: import → export → re-import preserves the room outline area. The
// plate is the clinic fixture — a real, non-overlapping plan (a plate whose room
// polygons overlap cannot round-trip: the importer reads any ring inside another
// as a void, which is correct for a drawing but lossy for two overlapping rooms).
test('a round-trip preserves every room outline area within tolerance', () => {
  const plan = getFixture('clinic');
  const back = parsePlan(toDxf(plan), 'round.dxf');
  assert.equal(back.rooms.length, plan.rooms.length, 'the plate must keep its room count');

  const before = plan.rooms.map((r) => r.area).sort((a, b) => a - b);
  const after = back.rooms.map((r) => r.area).sort((a, b) => a - b);
  before.forEach((area, i) => {
    assert.ok(relative(after[i], area) < 0.01, `room ${i}: ${after[i]} vs ${area}`);
  });
});

test('every room keeps its program through the round-trip', () => {
  const plan = getFixture('mall');
  const back = parsePlan(toDxf(plan), 'round.dxf');

  const count = (rooms) => rooms.reduce((m, r) => ({ ...m, [r.program]: (m[r.program] ?? 0) + 1 }), {});
  assert.deepEqual(count(back.rooms), count(plan.rooms));
});

test('a curved outline survives the round-trip', () => {
  const atrium = [];
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 16) {
    atrium.push({ x: 30000 + Math.cos(a) * 6000, y: 20000 + Math.sin(a) * 6000 });
  }
  const plan = parsePlan(JSON.stringify({ rooms: [{ name: 'Atrium', poly: atrium }] }), 'p.json');
  const back = parsePlan(toDxf(plan), 'round.dxf');
  assert.equal(back.rooms.length, 1);
  assert.ok(relative(back.rooms[0].area, plan.rooms[0].area) < 0.01, 'the curve must keep its area');
});

test('a hole survives the round-trip', () => {
  const plan = parsePlan(JSON.stringify({
    rooms: [{
      name: 'Atrium',
      poly: [{ x: 0, y: 0 }, { x: 12000, y: 0 }, { x: 12000, y: 12000 }, { x: 0, y: 12000 }],
      holes: [[{ x: 4000, y: 4000 }, { x: 8000, y: 4000 }, { x: 8000, y: 8000 }, { x: 4000, y: 8000 }]]
    }]
  }), 'p.json');

  const back = parsePlan(toDxf(plan), 'round.dxf');
  assert.equal(back.rooms.length, 1);
  assert.equal(back.rooms[0].holes.length, 1, 'the void in the plate must come back as a hole');
});

test('an empty plate still exports a valid document', () => {
  const text = toDxf({ rooms: [] });
  assert.match(text, /2\r?\nENTITIES/);
  assert.ok(text.trimEnd().endsWith('EOF'));
});
