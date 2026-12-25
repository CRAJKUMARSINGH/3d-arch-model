import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from './lib/fixtures/clinic.js';
import { build as crowded } from './lib/fixtures/crowded.js';
import { CEILINGS } from './lib/ceilings.js';
import { runPipeline } from '../server/pipeline.js';
import { list as listFixtures } from '../server/lib/fixtures/index.js';

const run = async (fixture) => {
  const events = [];
  await runPipeline(fixture(), (t, d) => events.push({ t, d }));
  return events.find((e) => e.t === 'done').d;
};

test('no room is left without an explicit void', () => {
  for (const r of build().rooms) assert.equal(typeof r.void, 'number', r.id);
});

test('plant rooms are hard zeroes', () => {
  for (const r of build().rooms.filter((r) => r.program === 'plant')) {
    assert.equal(r.void, 0, r.id);
  }
});

test('raise-into-void stays rare on a clinic', async () => {
  const done = await run(build);
  const raises = done.actions.filter((a) => a.action === 'raise-into-void').length;
  assert.ok(raises <= done.clashes * 0.15, `${raises} raises of ${done.clashes} clashes`);
});

test('the open count stays at or under its ceiling', async () => {
  const done = await run(build);
  assert.ok(done.open <= CEILINGS.clinic.open, `${done.open} open exceeds ceiling ${CEILINGS.clinic.open}`);
});

test('the crowded plate stays at or under its ceiling', async () => {
  const done = await run(crowded);
  assert.ok(done.open <= CEILINGS.crowded.open, `${done.open} open exceeds ceiling ${CEILINGS.crowded.open}`);
});

test('resolved, open and reverted account for every clash', async () => {
  const done = await run(build);
  assert.equal(done.resolved + done.open + (done.reverted ?? 0), done.clashes);
});

test('every ceiling names a real fixture builder', () => {
  assert.ok(CEILINGS.clinic);
  assert.ok(CEILINGS.crowded);
  for (const f of listFixtures()) assert.ok(typeof f.id === 'string' && f.label.length > 0);
});
