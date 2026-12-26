import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'runs-'));
const runs = await import('../server/lib/runs.js');
runs.use(dir);
runs.reset();

test('a run id is slugged from the plate and never repeats', () => {
  assert.equal(runs.nextId('Demo Plate'), 'demo-plate-001');
  assert.equal(runs.nextId('Demo Plate'), 'demo-plate-002');
  assert.equal(runs.nextId(''), 'run-003');
});

test('a saved run comes back off disk with its numbers', () => {
  const full = {
    id: 'demo-001', seed: 'abcd1234', ms: 5, elements: 120, clashes: 30, resolved: 28,
    open: 2, reverted: 0, exceptions: [{ id: 'c1' }, { id: 'c2' }], passes: 3,
    boqTotal: 250000, rev: 'B', sheets: [{ no: 'C-001', rev: 'A' }],
    model: { elements: new Array(120) }, drawings: [{ svg: '<svg/>' }]
  };
  runs.save(full);

  const back = runs.load('demo-001');
  assert.equal(back.id, 'demo-001');
  assert.equal(back.open, 2);
  assert.equal(back.boqTotal, 250000);
  assert.equal(back.exceptions, 2, 'the exception list is stored as its count');
  assert.equal(back.model, undefined, 'the heavy model is not persisted');
  assert.equal(back.drawings, undefined, 'the SVG sheets are not persisted');
  assert.ok(back.savedAt, 'a run records when it was stored');
});

test('an unknown run is a miss, not a throw', () => {
  assert.equal(runs.load('nope'), null);
});

test('the store lists what it holds', () => {
  assert.deepEqual(runs.list(), ['demo-001']);
});
