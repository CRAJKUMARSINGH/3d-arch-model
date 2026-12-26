import test from 'node:test';
import assert from 'node:assert/strict';
import { routeAabb, routeLength, bendCount } from '../server/lib/route.js';
import { length, CEIL_H } from '../server/lib/model.js';
import { resolveIterative } from '../server/lib/resolve.js';
import { detect } from '../server/lib/clash.js';

// --- B-09: run services are polylines -----------------------------------------
// A run service (duct, pipe, conduit) is a route with a swept cross-section.
// Deriving its box from the route must reproduce the old hard-coded formulas
// exactly, or clash detection and the compare baseline would move.

test('a duct route derives the hard-coded duct box', () => {
  const x = 1500;
  const cy = 8000;
  const w = 12000;
  const route = [
    { x: x + 300, y: cy, z: CEIL_H + 150 },
    { x: x + 300 + (w - 600), y: cy, z: CEIL_H + 150 }
  ];
  assert.deepEqual(
    routeAabb(route, { w: 0, d: 600, h: 300 }),
    { x: x + 300, y: cy - 300, z: CEIL_H, w: w - 600, d: 600, h: 300 }
  );
});

test('a pipe route derives the hard-coded pipe box', () => {
  const x = 0;
  const y = 4000;
  const w = 10000;
  const d = 8000;
  const route = [
    { x: x + w / 2, y: y + 300, z: CEIL_H - 120 },
    { x: x + w / 2, y: y + 300 + Math.max(200, d - 600), z: CEIL_H - 120 }
  ];
  assert.deepEqual(
    routeAabb(route, { w: 160, d: 0, h: 160 }),
    { x: x + w / 2 - 80, y: y + 300, z: CEIL_H - 200, w: 160, d: Math.max(200, d - 600), h: 160 }
  );
});

test('a conduit route derives the hard-coded conduit box', () => {
  const x = 600;
  const cy = 9000;
  const w = 15000;
  const route = [
    { x: x + 150, y: cy, z: CEIL_H + 240 },
    { x: x + 150 + (w - 300), y: cy, z: CEIL_H + 240 }
  ];
  assert.deepEqual(
    routeAabb(route, { w: 0, d: 80, h: 80 }),
    { x: x + 150, y: cy - 40, z: CEIL_H + 200, w: w - 300, d: 80, h: 80 }
  );
});

test('the mep agent emits run services whose box is the bounding box of their route', async () => {
  const { mep } = await import('../server/agents/mep.js');
  const plan = { rooms: [{ id: 'R1', program: 'plant', bbox: { x: 0, y: 0, w: 12000, d: 12000 } }] };

  const runs = [];
  for await (const batch of mep(plan, ['R1'], 'mepB', 'services')) runs.push(...batch);

  const routed = runs.filter((e) => e.route);
  assert.ok(routed.length > 0, 'the agent must emit routed runs');
  for (const e of routed) {
    assert.deepEqual(e.aabb, routeAabb(e.route, e.profile), `${e.id} box must match its route`);
  }
});

// A straight two-point route measures exactly what the old box did; a spliced
// jog is longer and reports its two bends.
test('a straight route measures the box length; a jog is longer with two bends', () => {
  const route = [{ x: 0, y: 0, z: 0 }, { x: 4000, y: 0, z: 0 }];
  const aabb = routeAabb(route, { w: 0, d: 600, h: 300 });

  assert.equal(routeLength(route), length(aabb));
  assert.equal(bendCount(route), 0);

  const jog = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 300, z: 0 },
    { x: 4000, y: 300, z: 0 },
    { x: 4000, y: 0, z: 0 }
  ];
  assert.equal(bendCount(jog), 2);
  assert.ok(routeLength(jog) > routeLength(route), 'a jog must measure longer than the straight run');
});

// A rerouted run keeps the box equal to its route's bounding box and clears the
// host: the detour is spliced into the centreline, not slid sideways.
test('a reroute splices two bends and the box is the route bounding box', () => {
  const plate = { bbox: { x: 0, y: 0, w: 60000, d: 24000 }, void: 0, rooms: [{ id: 'R1', program: 'office', void: 0 }] };

  const profile = { w: 0, d: 600, h: 300 };
  const route = [{ x: 500, y: 5000, z: CEIL_H + 150 }, { x: 5000, y: 5000, z: CEIL_H + 150 }];
  const duct = { id: 'MEP-1', discipline: 'MEP', type: 'duct', route, profile, aabb: routeAabb(route, profile), meta: {} };
  const host = { id: 'ARCH-1', discipline: 'ARCH', type: 'wall', aabb: { x: 1000, y: 4000, z: 0, w: 100, d: 2000, h: 3300 } };

  assert.equal(detect([duct, host]).length, 1, 'the scene must start with one clash');

  const out = resolveIterative([duct, host], plate);

  assert.equal(out.remaining.length, 0, 'the clash must clear');
  assert.equal(bendCount(duct.route), 2, 'the rerouted run carries exactly two bends');
  assert.equal(duct.route.length, 4);
  assert.deepEqual(duct.aabb, routeAabb(duct.route, duct.profile), 'the box must bound its route');
  assert.ok(out.actions.some((a) => a.element === 'MEP-1' && a.action.startsWith('reroute')));
});
