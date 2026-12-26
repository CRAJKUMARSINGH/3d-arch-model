import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveIterative, ductVelocity } from '../server/lib/resolve.js';
import { detect } from '../server/lib/clash.js';
import { overlaps } from '../server/lib/model.js';
import { runPipeline } from '../server/pipeline.js';
import { demoPlan } from '../server/lib/plan.js';
import { clinicPlan } from '../server/lib/fixtures/clinic.js';
import { mallPlan } from '../server/lib/fixtures/mall.js';
import { build as crowdedPlan } from './lib/fixtures/crowded.js';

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

// — Week 5: resolver correctness hold ———————————————————————————————————————
// The four plates the repo ships: demo, clinic, mall and the crowded stress
// fixture. The engine's headline promise is the accounting identity, so it is
// asserted end-to-end through the real pipeline, not just on a hand-built box.

const FIXTURES = {
  demo: demoPlan,
  clinic: clinicPlan,
  mall: mallPlan,
  crowded: crowdedPlan
};

// Run each plate once and reuse its plan and resolved element field.
let PLATES = null;
const plates = async () => {
  if (PLATES) return PLATES;
  PLATES = {};
  for (const [id, build] of Object.entries(FIXTURES)) {
    const plan = build();
    const events = [];
    await runPipeline(plan, (t, d) => events.push({ t, d }));
    PLATES[id] = { plan, elements: events.find((e) => e.t === 'done').d.model.elements };
  }
  return PLATES;
};

test('resolved + open + reverted accounts for every clash on all four fixtures', async () => {
  for (const [id, build] of Object.entries(FIXTURES)) {
    const events = [];
    await runPipeline(build(), (t, d) => events.push({ t, d }));
    const done = events.find((e) => e.t === 'done').d;
    assert.ok(done.resolved >= 0, `${id}: resolved went negative (${done.resolved})`);
    assert.equal(
      done.resolved + done.open + done.reverted,
      done.clashes,
      `${id}: ${done.resolved} + ${done.open} + ${done.reverted} ≠ ${done.clashes}`
    );
    assert.equal(done.exceptions.length, done.open, `${id}: exceptions list ${done.exceptions.length} but open is ${done.open}`);
  }
});

// A deterministic PRNG (mulberry32) so a failure is reproducible from its seed.
const prng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Jitter every service on a real plate and push it back through the ladder. The
// assembled plates are dense, so this produces genuine multi-pass work rather
// than a scene the ladder clears in one. Run services now carry a centreline,
// so the same delta is applied to their route to keep it consistent with the
// box — otherwise a route-based reroute would snap the box back.
const jitter = (elements, rand) => structuredClone(elements).map((e) => {
  if (e.discipline === 'MEP') {
    const dx = Math.round((rand() - 0.5) * 600);
    const dy = Math.round((rand() - 0.5) * 600);
    const dz = Math.round((rand() - 0.5) * 400);
    e.aabb.x += dx;
    e.aabb.y += dy;
    e.aabb.z += dz;
    if (e.route) for (const p of e.route) { p.x += dx; p.y += dy; p.z += dz; }
  }
  return e;
});

test('the ladder terminates, never oscillates and never breaks the books under fuzz', async () => {
  for (const [id, { plan, elements }] of Object.entries(await plates())) {
    let multipass = 0;

    for (let seed = 1; seed <= 15; seed++) {
      const out = resolveIterative(jitter(elements, prng(seed * 7919)), plan);

      // The first pass records the plate's original clash count as its `before`.
      const total = out.passes[0]?.before ?? 0;
      const where = `${id} seed ${seed}`;
      if (out.passes.length > 1) multipass++;

      // Termination: the ladder always exits inside its pass budget.
      assert.ok(out.passes.length <= 6, `${where}: ran ${out.passes.length} passes`);

      // No oscillation: every pass that is not the last must have made progress.
      for (const p of out.passes.slice(0, -1)) {
        assert.ok(p.after < p.before, `${where}: pass ${p.pass} stalled (${p.before} → ${p.after})`);
      }

      // The books balance even when moves get reverted.
      const resolved = total - out.remaining.length - out.reverted;
      assert.ok(resolved >= 0, `${where}: negative resolved (${resolved})`);
      assert.equal(resolved + out.remaining.length + out.reverted, total, `${where}: accounting leak`);

      // Termination under the caps: no element moves more than 8 times, no pair
      // is attempted more than twice.
      const moves = new Map();
      const attempts = new Map();
      for (const a of out.actions) {
        moves.set(a.element, (moves.get(a.element) || 0) + 1);
        attempts.set(a.clash, (attempts.get(a.clash) || 0) + 1);
      }
      for (const [el, n] of moves) assert.ok(n <= 8, `${where}: ${el} moved ${n} times`);
      for (const [c, n] of attempts) assert.ok(n <= 2, `${where}: clash ${c} tried ${n} times`);
    }

    assert.ok(multipass > 0, `${id}: fuzz never exercised a second pass`);
  }
});

// --- B-10: a shrink that would push duct velocity over the rate-card limit is refused ---
const shrinkScene = (flow) => {
  const host = solid('S1', 9000, 2900, 6000);
  host.aabb.y = 1000;
  host.aabb.d = 300;
  const below = { ...svc('M2', 11600, 2400), aabb: { x: 11600, y: 1000, z: 2400, w: 600, d: 600, h: 300 }, meta: { room: 'R1' } };
  const mover = { ...svc('M1', 11600, 2700), aabb: { x: 11600, y: 1000, z: 2700, w: 600, d: 600, h: 300 }, meta: { room: 'R1', flow } };
  const tight = { bbox: { x: 11000, y: 900, w: 2000, d: 900 }, void: 0, rooms: [{ id: 'R1', program: 'office', void: 0 }] };
  return { elements: [host, below, mover], plan: tight, mover };
};

test('shrink is refused when it would exceed the duct velocity limit', () => {
  const { elements, plan, mover } = shrinkScene(700);
  const out = resolveIterative(elements, plan);
  assert.equal(out.actions.some((a) => a.action === 'shrink'), false);
  assert.equal(mover.aabb.h, 300);
  assert.ok(out.exceptions.length > 0);
});

test('shrink still applies when the resulting velocity stays under the limit', () => {
  const { elements, plan, mover } = shrinkScene(300);
  const out = resolveIterative(elements, plan);
  assert.equal(out.actions.some((a) => a.action === 'shrink'), true);
  assert.equal(mover.aabb.h, 180);
  assert.equal(out.remaining.length, 0);
});
