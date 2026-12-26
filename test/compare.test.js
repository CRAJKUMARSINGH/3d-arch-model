import test from 'node:test';
import assert from 'node:assert/strict';
import { compareAll } from '../scripts/compare.js';

test('all three plates complete and report comparable metrics', async () => {
  const rows = await compareAll();

  assert.deepEqual(rows.map((r) => r.id), ['demo', 'clinic', 'mall', 'stack']);
  for (const r of rows) {
    assert.ok(r.elements > 0);
    assert.equal(r.resolved + r.open + r.reverted, r.clashes);
    assert.ok(r.exceptions >= 0);
    assert.ok(Number.isFinite(r.total));
  }
});

test('deltas are measured against the first plate', async () => {
  const rows = await compareAll(['demo', 'clinic']);
  assert.equal(rows[0].deltaExceptions, 0);
  assert.equal(rows[1].deltaExceptions, rows[1].exceptions - rows[0].exceptions);
  assert.equal(rows[1].deltaTotal, +(rows[1].total - rows[0].total).toFixed(2));
});

test('each plate prices on its own basis', async () => {
  const rows = await compareAll(['demo', 'clinic', 'mall']);
  assert.equal(rows[0].multiplier, 1);
  assert.equal(rows[1].multiplier, 1.45);
  assert.equal(rows[2].multiplier, 1.25);
});

test('an unknown fixture fails loudly', async () => {
  await assert.rejects(() => compareAll(['nope']), /unknown fixture/);
});
