import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlan, demoPlan } from '../server/lib/plan.js';

test('a room with no program and no matching name throws', () => {
  assert.throws(
    () => parsePlan(JSON.stringify({ rooms: [{ name: 'Room 1', w: 4000, d: 4000 }] }), 'p.json'),
    /no program/
  );
});

test('a program is inferred from a descriptive name', () => {
  const plan = parsePlan(JSON.stringify({ rooms: [{ name: 'Male toilets', w: 4000, d: 4000 }] }), 'p.json');
  assert.equal(plan.rooms[0].program, 'wet');
});

test('an explicit program beats the name', () => {
  const plan = parsePlan(JSON.stringify({ rooms: [{ name: 'Male toilets', program: 'boh', w: 4000, d: 4000 }] }), 'p.json');
  assert.equal(plan.rooms[0].program, 'boh');
});

test('undersized rooms are rejected', () => {
  assert.throws(() => parsePlan(JSON.stringify({ rooms: [{ program: 'office', w: 400, d: 400 }] }), 'p.json'), /0.81/);
});

test('more than 400 rooms is rejected', () => {
  const rooms = Array.from({ length: 401 }, (_, i) => ({ id: `R${i}`, program: 'office', w: 4000, d: 4000, x: i * 5000 }));
  assert.throws(() => parsePlan(JSON.stringify({ rooms }), 'p.json'), /400/);
});

test('area comes from the polygon, not w × d', () => {
  const tri = [{ x: 0, y: 0 }, { x: 9000, y: 0 }, { x: 0, y: 9000 }];
  const plan = parsePlan(JSON.stringify({ rooms: [{ program: 'office', poly: tri }] }), 'p.json');
  assert.equal(plan.rooms[0].area, 40500000);
});

test('the bounding box is derived, never trusted', () => {
  const plan = parsePlan(JSON.stringify({ rooms: [{ program: 'office', w: 4000, d: 4000, x: 7000, y: 2000 }] }), 'p.json');
  assert.deepEqual(plan.bbox, { x: 7000, y: 2000, w: 4000, d: 4000, h: 2700 });
});

test('the demo plate resolves every program by name', () => {
  for (const room of demoPlan().rooms) assert.ok(room.program, room.name);
});

test('void defaults to zero when the document omits it', () => {
  const plan = parsePlan(JSON.stringify({ rooms: [{ program: 'office', w: 4000, d: 4000 }] }), 'p.json');
  assert.equal(plan.void, 0);
  assert.equal(plan.rooms[0].void, 0);
});

test('a room override beats the plan default', () => {
  const plan = parsePlan(JSON.stringify({ void: 900, rooms: [{ program: 'plant', w: 4000, d: 4000, void: 0 }] }), 'p.json');
  assert.equal(plan.void, 900);
  assert.equal(plan.rooms[0].void, 0);
});

test('plan height includes the void', () => {
  const plan = parsePlan(JSON.stringify({ void: 900, rooms: [{ program: 'office', w: 4000, d: 4000 }] }), 'p.json');
  assert.equal(plan.bbox.h, 2700 + 900);
});

// Week 14: fuzz the intake. Garbage in must be a clear, caught domain Error —
// never a crash from a property access on a missing field, and never a plan
// that half-built itself.
test('the intake never crashes on a malformed document', () => {
  const prng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const NOISE = [
    '', '   ', 'not json', '{', '}', 'null', 'true', '42', '[]', '{}',
    '{"rooms":null}', '{"rooms":[]}', '{"rooms":5}', '{"rooms":[{}]}',
    '{"rooms":[{"name":"x"}]}', '{"rooms":[{"program":"office"}]}',
    '{"rooms":[{"program":"office","w":"wide","d":4000}]}',
    '{"rooms":[{"program":"office","poly":[]}]}',
    '{"rooms":[{"program":"office","poly":[{"x":0}]}]}',
    'SECTION\n', '0\nSECTION\n2\nENTITIES\n0\nENDSEC\n'
  ];

  for (let seed = 0; seed < 300; seed++) {
    const pick = NOISE[Math.floor(prng(seed + 1)() * NOISE.length)];
    let result;
    try {
      result = parsePlan(pick, seed % 2 ? 'plan.json' : 'plan.dxf');
    } catch (err) {
      assert.ok(err instanceof Error, `seed ${seed}: threw a non-Error`);
      assert.equal(typeof err.message, 'string', `seed ${seed}: no message`);
      assert.equal(/Cannot read|undefined is not/.test(err.message), false, `seed ${seed}: raw crash — ${err.message}`);
      continue;
    }
    assert.ok(Array.isArray(result.rooms) && result.rooms.length > 0, `seed ${seed}: empty plan`);
    assert.ok(result.bbox && Number.isFinite(result.bbox.w), `seed ${seed}: no derived bbox`);
  }
});
