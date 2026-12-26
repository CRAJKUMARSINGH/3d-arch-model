import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../server/pipeline.js';
import { demoPlan } from '../server/lib/plan.js';

test('a full run completes and reports every stage', async () => {
  const events = [];
  const model = await runPipeline(demoPlan(), (type, data) => events.push({ type, data }));

  const done = events.find((e) => e.type === 'done');
  assert.ok(done, 'pipeline must emit done');
  assert.equal(done.data.sheets.length, 6);
  assert.deepEqual(done.data.sheets.map((s) => s.no), ['A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'Q-401']);
  assert.ok(done.data.elements > 100);
  assert.ok(model.boq.total > 0);
  assert.ok(events.some((e) => e.type === 'resolve:pass'));
  assert.equal(done.data.open + done.data.resolved + done.data.reverted, done.data.clashes);
});
