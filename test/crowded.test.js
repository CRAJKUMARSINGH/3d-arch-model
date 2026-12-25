import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from './lib/fixtures/crowded.js';
import { runPipeline } from '../server/pipeline.js';

test('the stress plate completes a full run', async () => {
  const events = [];
  const model = await runPipeline(build(), (type, data) => events.push({ type, data }));
  assert.ok(model.elements.length > 50);
  assert.ok(events.some((e) => e.type === 'done'));
});

test('every unresolved clash carries a reason', async () => {
  const events = [];
  await runPipeline(build(), (type, data) => events.push({ type, data }));
  const done = events.find((e) => e.type === 'done').data;
  for (const ex of done.exceptions) assert.ok(ex.reason);
  assert.equal(done.open, done.exceptions.length);
});
