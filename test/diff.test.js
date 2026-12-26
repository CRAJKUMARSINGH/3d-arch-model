import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Week 5: two runs are compared element-by-element and clash-by-clash. The diff
// reads the light snapshot a run stores, never the heavy model.
const dir = mkdtempSync(join(tmpdir(), 'diff-'));
const runs = await import('../server/lib/runs.js');
runs.use(dir);
runs.reset();

const el = (id, { x = 0, y = 0, z = 0, type = 'wall' } = {}) => ({
  id, type, discipline: 'archA', level: 0,
  aabb: { x, y, z, w: 200, d: 100, h: 3000 }
});

const clash = (service, host) => ({
  id: `C-${service}-${host}`, service, host, serviceType: 'duct', hostType: 'beam',
  level: 0, at: { x: 1, y: 2, z: 3 }, severity: 'hard', depth: 30
});

test('a record keeps a light element snapshot, not the model', () => {
  const rec = runs.record({
    id: 'a-001', elements: 2,
    model: { elements: [el('wall-001'), el('beam-001', { type: 'beam' })] },
    drawings: [{ svg: '<svg/>' }]
  });

  assert.equal(rec.model, undefined, 'the heavy model is not persisted');
  assert.equal(rec.drawings, undefined, 'the SVG sheets are not persisted');
  assert.deepEqual(rec.snapshot, [
    { id: 'wall-001', type: 'wall', level: 0, x: 0, y: 0, z: 0 },
    { id: 'beam-001', type: 'beam', level: 0, x: 0, y: 0, z: 0 }
  ]);
});

test('a diff reports added, removed and moved elements', () => {
  const before = runs.record({ id: 'r-001', model: { elements: [el('wall-001'), el('wall-002'), el('wall-003', { x: 100 })] } });
  const after = runs.record({ id: 'r-002', model: { elements: [el('wall-001'), el('wall-003', { x: 900 }), el('wall-004')] } });

  const d = runs.diff(before, after);
  assert.deepEqual(d.elements.added, ['wall-004']);
  assert.deepEqual(d.elements.removed, ['wall-002']);
  assert.deepEqual(d.elements.moved.map((m) => m.id), ['wall-003']);
  assert.deepEqual(d.elements.moved[0].from, { x: 100, y: 0, z: 0 });
  assert.deepEqual(d.elements.moved[0].to, { x: 900, y: 0, z: 0 });
  assert.equal(d.elements.before, 3);
  assert.equal(d.elements.after, 3);
});

test('a diff reports resolved and opened clashes', () => {
  const before = runs.record({ id: 'r-003', model: { elements: [] }, clashesList: [clash('duct-001', 'beam-001'), clash('duct-002', 'beam-002')] });
  const after = runs.record({ id: 'r-004', model: { elements: [] }, clashesList: [clash('duct-002', 'beam-002'), clash('duct-009', 'wall-009')] });

  const d = runs.diff(before, after);
  assert.deepEqual(d.clashes.resolved.map((c) => c.service), ['duct-001']);
  assert.deepEqual(d.clashes.opened.map((c) => c.service), ['duct-009']);
  assert.equal(d.clashes.before, 2);
  assert.equal(d.clashes.after, 2);
});

test('two stored runs diff off disk', () => {
  runs.save({ id: 'stored-001', model: { elements: [el('wall-001')] }, clashesList: [clash('duct-001', 'beam-001')] });
  runs.save({ id: 'stored-002', model: { elements: [el('wall-001'), el('wall-002')] }, clashesList: [] });

  const d = runs.diff(runs.load('stored-001'), runs.load('stored-002'));
  assert.equal(d.a, 'stored-001');
  assert.equal(d.b, 'stored-002');
  assert.deepEqual(d.elements.added, ['wall-002']);
  assert.deepEqual(d.clashes.resolved.map((c) => c.service), ['duct-001']);
});
