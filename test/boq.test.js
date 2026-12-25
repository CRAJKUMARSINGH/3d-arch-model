import test from 'node:test';
import assert from 'node:assert/strict';
import { takeoff } from '../server/lib/boq.js';
import { polygonElement } from '../server/lib/model.js';

const wall = (w, h = 3300) => ({ discipline: 'ARCH', type: 'wall', aabb: { x: 0, y: 0, z: 0, w, d: 150, h } });

test('quantities come from geometry', () => {
  const boq = takeoff([wall(4000)]);
  assert.equal(boq.rows[0].unit, 'm2');
  assert.ok(boq.rows[0].qty > 13);
});

test('waste is applied to the measured quantity', () => {
  const boq = takeoff([wall(4000)]);
  assert.equal(boq.rows[0].qty, +(13.2 * 1.08).toFixed(2));
});

test('contingency is exactly ten percent of subtotal', () => {
  const boq = takeoff([wall(4000), wall(8000)]);
  assert.equal(boq.contingency, +(boq.subtotal * 0.1).toFixed(2));
  assert.equal(boq.total, +(boq.subtotal + boq.contingency).toFixed(2));
});

test('total is the sum of the rows', () => {
  const boq = takeoff([wall(4000), wall(8000)]);
  assert.equal(boq.subtotal, +boq.rows.reduce((s, r) => s + r.total, 0).toFixed(2));
});

test('every row is priced at its own rate', () => {
  for (const row of takeoff([wall(4000), wall(8000)]).rows) {
    assert.equal(row.total, +(row.qty * row.rate).toFixed(2));
  }
});

test('a multiplier scales the rate, not the quantity', () => {
  const plain = takeoff([wall(4000)]);
  const loaded = takeoff([wall(4000)], { multiplier: 1.45 });
  assert.equal(loaded.rows[0].qty, plain.rows[0].qty);
  assert.equal(loaded.rows[0].rate, +(plain.rows[0].rate * 1.45).toFixed(2));
  assert.equal(loaded.multiplier, 1.45);
});

test('a polygon element is priced on its outline area, not its box', () => {
  const L = [{ x: 0, y: 0 }, { x: 8000, y: 0 }, { x: 8000, y: 3000 }, { x: 3000, y: 3000 }, { x: 3000, y: 8000 }, { x: 0, y: 8000 }];
  const el = polygonElement({ discipline: 'ARCH', type: 'ceiling', poly: L, z: 2700, h: 20 });
  assert.ok(Math.abs(takeoff([el]).rows[0].qty - 39 * 1.1) < 0.05);
});

test('rows sort by code so two runs agree', () => {
  const boq = takeoff([wall(4000), { discipline: 'MEP', type: 'duct', aabb: { x: 0, y: 0, z: 2700, w: 4000, d: 600, h: 300 } }]);
  assert.deepEqual(boq.rows.map((r) => r.code), [...boq.rows.map((r) => r.code)].sort());
});

test('an element type with no rate is skipped', () => {
  assert.equal(takeoff([{ discipline: 'FFE', type: 'unobtainium', aabb: { x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 } }]).rows.length, 0);
});

test('every row is priced at the fixture basis', async () => {
  const { get } = await import('../server/lib/fixtures/index.js');
  const { runPipeline } = await import('../server/pipeline.js');

  let done = null;
  await runPipeline(get('clinic'), (t, d) => { if (t === 'done') done = d; });

  assert.equal(done.boq.multiplier, 1.45);
  for (const row of done.boq.rows) {
    assert.equal(+row.total.toFixed(2), +(row.qty * row.rate).toFixed(2));
  }
});
