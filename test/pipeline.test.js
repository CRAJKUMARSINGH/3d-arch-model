import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../server/pipeline.js';
import { demoPlan } from '../server/lib/plan.js';

test('a full run completes and reports every stage', async () => {
  const events = [];
  const model = await runPipeline(demoPlan(), (type, data) => events.push({ type, data }));

  const done = events.find((e) => e.type === 'done');
  assert.ok(done, 'pipeline must emit done');
  assert.match(done.data.id, /^demo-\d{3}$/, 'the run must carry an id slugged from the plate');
  assert.equal(done.data.sheets.length, 10);
  assert.deepEqual(done.data.sheets.map((s) => s.no), ['C-001', 'A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'W-701', 'F-601', 'E-801', 'Q-401']);
  assert.ok(done.data.elements > 100);
  assert.ok(model.boq.total > 0);
  assert.ok(events.some((e) => e.type === 'resolve:pass'));
  assert.equal(done.data.open + done.data.resolved + done.data.reverted, done.data.clashes);
});

// Week 7 B-14: the run is seeded from the plate and the seed is echoed to the
// client, so two runs of the same plate must agree element-for-element. Nothing
// downstream may depend on Promise.all completion order or on Date.now.
test('two identical runs agree element-for-element and echo the same seed', async () => {
  const runOnce = async () => {
    const events = [];
    await runPipeline(demoPlan(), (type, data) => events.push({ type, data }));
    return {
      done: events.find((e) => e.type === 'done').data,
      planner: events.find((e) => e.type === 'planner:done').data
    };
  };

  const a = await runOnce();
  const b = await runOnce();

  assert.match(a.done.seed, /^[0-9a-f]{8}$/, 'the run must carry an 8-hex seed');
  assert.equal(a.done.seed, b.done.seed, 'the same plate must seed the same run');
  assert.equal(a.planner.seed, a.done.seed, 'planner:done and done must agree on the seed');

  assert.equal(a.done.elements, b.done.elements);
  assert.equal(a.done.clashes, b.done.clashes);
  assert.equal(a.done.resolved, b.done.resolved);
  assert.equal(a.done.open, b.done.open);

  const ids = (d) => d.model.elements.map((e) => e.id);
  const boxes = (d) => d.model.elements.map((e) =>
    `${e.aabb.x},${e.aabb.y},${e.aabb.z},${e.aabb.w},${e.aabb.d},${e.aabb.h}`);
  assert.deepEqual(ids(a.done), ids(b.done), 'element order must be identical across runs');
  assert.deepEqual(boxes(a.done), boxes(b.done), 'every resolved box must be identical across runs');
});

// Week 14: the suite must be deterministic — no assertion may flake on run
// order or wall clock. Three runs of the same plate must serialise to the same
// payload once the run's own id and elapsed-ms are set aside.
test('three runs of the same plate serialise identically', async () => {
  const runOnce = async () => {
    let done = null;
    await runPipeline(demoPlan(), (type, data) => { if (type === 'done') done = data; });
    const { ms, id, ...stable } = done;
    return JSON.stringify(stable);
  };

  const a = await runOnce();
  assert.equal(a, await runOnce(), 'run 2 drifted from run 1');
  assert.equal(a, await runOnce(), 'run 3 drifted from run 1');
});

test('the coordination plan sheet states the run own element count and marks the open clashes', async () => {
  const done = await new Promise((resolve, reject) => {
    runPipeline(demoPlan(), (event, payload) => { if (event === 'done') resolve(payload); }).catch(reject);
  });
  const coord = done.drawings.find((d) => d.no === 'C-001');
  assert.ok(coord, 'the sheet set must carry the coordination plan');
  assert.match(coord.title, /COORDINATION PLAN/);
  assert.ok(coord.svg.includes('LEVEL 01 — COORDINATION PLAN'), 'the sheet must be titled as the announcement titles it');
  assert.ok(coord.svg.includes(`${done.elements} elements`), 'the sheet states the count this run produced, not the ad 110+');
  assert.equal((coord.svg.match(/<circle/g) || []).length, done.open * 2, 'one marker per open clash');
});
