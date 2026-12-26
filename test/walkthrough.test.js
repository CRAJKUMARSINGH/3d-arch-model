import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programAt, buildPath } from '../server/lib/walkthrough.js';
import { get as getFixture } from '../server/lib/fixtures/index.js';

test('every dwell carries the program it stands in', () => {
  const plan = getFixture('clinic');
  const programs = new Set(plan.rooms.map((r) => r.program));
  for (const dwell of buildPath(plan).dwells) {
    assert.ok(dwell.program, `dwell at ${dwell.at}s has no program`);
    assert.ok(programs.has(dwell.program), `${dwell.program} is not a plan program`);
  }
});

test('programAt reads the containing room and null outside', () => {
  const plan = getFixture('clinic');
  const room = plan.rooms[0];
  assert.equal(programAt(plan, { x: room.bbox.x + 10, y: room.bbox.y + 10 }), room.program);
  assert.equal(programAt(plan, { x: -5000, y: -5000 }), null);
});

test('the walk exposes a timeline, its waypoints and its dwells', () => {
  const walk = buildPath(getFixture('clinic'));
  assert.ok(walk.durationS > 0, 'the walk must carry a top-level duration');
  assert.ok(walk.waypoints.length >= 2, 'the walk must expose its waypoints');
  assert.equal(walk.dwells.length, walk.waypoints.length, 'one dwell per waypoint');
  for (const dwell of walk.dwells) {
    assert.ok(dwell.at <= walk.durationS, `dwell at ${dwell.at}s is past ${walk.durationS}s`);
    assert.ok(dwell.eyeMm > 0, 'each dwell records the eye height of its program');
  }
});
