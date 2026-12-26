import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveIterative } from '../server/lib/resolve.js';
import { detect } from '../server/lib/clash.js';
import { overlaps } from '../server/lib/model.js';

const plate = (w, d) => ({
  bbox: { x: 0, y: 0, w, d },
  void: 0,
  rooms: [{ id: 'R1', program: 'office', void: 0 }]
});

const svc = (id, x, z, type = 'duct') => ({
  id, discipline: 'MEP', type,
  aabb: { x, y: 0, z, w: 600, d: 600, h: 300 },
  meta: {}
});

const solid = (id, x, z, w, type = 'beam') => ({
  id, discipline: 'STR', type,
  aabb: { x, y: -300, z, w, d: 1200, h: 600 }
});

const wall = (id, x, w, d = 200, h = 3300) => ({
  id, discipline: 'ARCH', type: 'wall',
  aabb: { x, y: 0, z: 0, w, d, h }
});

test('drops a duct under a beam within two passes', () => {
  const elements = [svc('MEP-1', 0, 2700), solid('STR-1', 0, 2800, 6000)];
  const out = resolveIterative(elements, plate(40000, 24000));
  assert.equal(out.remaining.length, 0);
  assert.ok(out.passes.length <= 2);
  assert.ok(elements[0].aabb.z < 2700);
});

test('reroutes when there is no headroom left', () => {
  const tall = { ...svc('MEP-1', 0, 2550), aabb: { x: 0, y: 0, z: 2550, w: 600, d: 600, h: 600 } };
  const elements = [tall, solid('STR-1', 0, 2800, 6000)];
  const out = resolveIterative(elements, plate(40000, 24000));
  const rerouted = out.actions.some((a) => a.action.startsWith('reroute') || a.action === 'shrink');
  assert.ok(rerouted || out.exceptions.length > 0);
  assert.ok(elements[0].aabb.z >= 2400);
});

test('records exceptions with a reason', () => {
  const elements = [svc('MEP-1', 4000, 2700), solid('STR-1', 0, 2800, 9000)];
  const out = resolveIterative(elements, { bbox: { x: 0, y: -100, w: 700, d: 200 } });
  for (const e of out.exceptions) assert.ok(typeof e.reason === 'string');
});

test('clean model produces no passes', () => {
  const out = resolveIterative([svc('MEP-1', 0, 2700)], plate(40000, 24000));
  assert.equal(detect([svc('MEP-1', 0, 2700)]).length, 0);
  assert.equal(out.passes.length, 0);
});

test('a reroute into a service of the same discipline is rejected', () => {
  const beam = solid('S1', 6000, 2800, 6000);
  const blocker = svc('M9', 14000, 2700);
  const mover = svc('M1', 11500, 2700);

  const out = resolveIterative([beam, blocker, mover], plate(40000, 24000));

  assert.equal(out.actions.at(0).element, 'M1');
  assert.notEqual(out.actions.at(0).action, 'reroute-x');
});

test('a reroute into a beam the service never touched is rejected', () => {
  const host = solid('S1', 6000, 2800, 6000);
  const far = solid('S2', 16000, 2800, 6000);
  const mover = svc('M1', 11500, 2700);

  const out = resolveIterative([host, far, mover], plate(40000, 24000));
  const move = out.actions.find((a) => a.element === 'M1');

  if (move?.action === 'reroute-x') {
    assert.ok(!overlaps(far.aabb, mover.aabb, 0));
  }
});

test('no accepted move leaves a service overlapping anything', () => {
  const els = [solid('S1', 6000, 2800, 6000), svc('M1', 11500, 2700), svc('M2', 11700, 2700)];
  resolveIterative(els, plate(30000, 24000));

  for (const e of els.filter((x) => x.discipline === 'MEP')) {
    for (const o of els) {
      if (o === e) continue;
      assert.equal(overlaps(e.aabb, o.aabb, 0), false, `${e.id} overlaps ${o.id}`);
    }
  }
});

test('the exception names the blocker it could not clear', () => {
  const beam = solid('S1', 0, 2800, 9000);
  const a = wall('A1', 0, 9000);
  const mover = svc('M1', 4000, 2700);

  const out = resolveIterative([beam, a, mover], plate(9000, 6000));
  assert.ok(out.exceptions.every((e) => e.reason === 'ladder exhausted' || e.reason.startsWith('still clashes with')));
});

test('a clash that clears on a later pass leaves no exception', () => {
  const beam = solid('S1', 6000, 2800, 6000);
  const a = wall('A1', 0, 200, 24000);
  const mover = svc('M1', 4000, 2700);

  const out = resolveIterative([beam, a, mover], plate(40000, 24000));
  const cleared = out.actions.map((x) => x.clash);
  for (const ex of out.exceptions) assert.equal(cleared.includes(ex.id), false);
});

test('exceptions are unique by clash id', () => {
  const els = [
    solid('S1', 0, 2800, 9000),
    wall('A1', 0, 9000),
    svc('M1', 4000, 2700),
    svc('M2', 4200, 2700)
  ];

  const ids = resolveIterative(els, plate(9000, 6000)).exceptions.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('exceptions sort by numeric clash id', () => {
  const els = [solid('S1', 0, 2800, 9000), svc('M1', 4000, 2700)];
  const ids = resolveIterative(els, plate(9000, 6000)).exceptions.map((e) => e.id);
  assert.deepEqual(ids, [...ids].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
});

test('one stubborn clash cannot eat the element budget', () => {
  const stuck = wall('A1', 4000, 200, 24000);
  const beam = solid('S1', 4000, 2800, 200);
  const mover = svc('M1', 4000, 2700);
  const behind = [solid('S2', 20000, 2800, 6000), svc('M2', 22500, 2700)];

  const out = resolveIterative([stuck, beam, mover, ...behind], plate(60000, 24000));
  assert.ok(out.actions.some((a) => a.element === 'M2'));
});

test('the pair cap fires with its own reason', () => {
  const els = [
    solid('S1', 0, 2800, 9000),
    wall('A1', 0, 9000),
    svc('M1', 4000, 2700)
  ];

  const reasons = resolveIterative(els, plate(9000, 6000)).exceptions.map((e) => e.reason);
  assert.ok(reasons.every((r) => /pair attempt cap|element move budget|ladder exhausted|still clashes/.test(r)));
});

test('a pair is not attempted more than twice', () => {
  const els = [
    solid('S1', 0, 2800, 9000),
    wall('A1', 0, 9000),
    svc('M1', 4000, 2700)
  ];

  const out = resolveIterative(els, plate(9000, 6000));
  const perClash = new Map();
  for (const a of out.actions) perClash.set(a.clash, (perClash.get(a.clash) || 0) + 1);
  for (const [, n] of perClash) assert.ok(n <= 2);
});

test('raise-into-void never fires on a zero-void plate', () => {
  const els = [solid('S1', 0, 2800, 9000), svc('M1', 4000, 2700)];
  const out = resolveIterative(els, plate(9000, 6000));
  assert.equal(out.actions.some((a) => a.action === 'raise-into-void'), false);
});

test('the rung targets ceiling plus void exactly', () => {
  const p = plate(9000, 6000);
  p.rooms[0].void = 900;
  const beam = solid('S1', 0, 2800, 9000);
  const a = wall('A1', 0, 9000);
  const mover = svc('M1', 4000, 2700);
  mover.meta = { room: p.rooms[0].id };

  const out = resolveIterative([beam, a, mover], p);
  const moved = out.actions.find((x) => x.action === 'raise-into-void' && x.element === 'M1');
  if (moved) assert.equal(mover.aabb.z, 2700 + 900 - mover.aabb.h);
});

test('a room override of zero blocks the rung inside a voided plate', () => {
  const p = plate(9000, 6000);
  p.void = 900;
  p.rooms[0].void = 0;
  const beam = solid('S1', 0, 2800, 9000);
  const a = wall('A1', 0, 9000);
  const mover = svc('M1', 4000, 2700);
  mover.meta = { room: p.rooms[0].id };

  assert.equal(resolveIterative([beam, a, mover], p).actions.some((x) => x.action === 'raise-into-void'), false);
});

const scene = () => [
  svc('M1', 0, 2700),
  solid('S1', 0, 2800, 6000),
  svc('M2', 8000, 2700),
  solid('S2', 8000, 2800, 6000)
];

test('every accepted action records the box before and after for rollback', () => {
  const out = resolveIterative(scene(), plate(40000, 24000));
  assert.ok(out.actions.length > 0);
  for (const a of out.actions) {
    assert.ok(a.before && a.after, `${a.element} missing a box snapshot`);
    assert.notDeepEqual(a.before, a.after);
  }
});

test('resolved stays net of reverts and never goes negative', () => {
  const total = detect(scene()).length;
  const out = resolveIterative(scene(), plate(40000, 24000));

  const resolved = total - out.remaining.length - out.reverted;
  assert.ok(out.reverted >= 0);
  assert.ok(resolved >= 0, `${resolved} resolved`);
  assert.equal(resolved + out.remaining.length + out.reverted, total);
});

test('the ledger cannot outgrow the moves that were accepted', () => {
  const elements = [solid('S1', 0, 2800, 9000), wall('A1', 0, 9000), svc('M1', 4000, 2700)];
  const out = resolveIterative(elements, plate(9000, 6000));

  const lastBox = new Map();
  for (const a of out.actions) lastBox.set(a.element, a.after);
  for (const a of out.actions) {
    const carried = lastBox.get(a.element);
    if (carried === a.after) {
      for (const o of elements) {
        if (o.id === a.element) continue;
        assert.equal(overlaps(carried, o.aabb, 0), false, `${a.element} settled overlapping ${o.id}`);
      }
    }
  }
});
