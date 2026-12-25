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
