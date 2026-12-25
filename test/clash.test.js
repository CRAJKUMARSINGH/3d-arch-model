import test from 'node:test';
import assert from 'node:assert/strict';
import { detect, buildIndex } from '../server/lib/clash.js';

const svc = (id, x, z, type = 'duct') => ({ id, discipline: 'MEP', type, aabb: { x, y: 0, z, w: 600, d: 600, h: 300 } });
const solid = (id, x, type = 'beam') => ({ id, discipline: 'STR', type, aabb: { x, y: -300, z: 2800, w: 6000, d: 1200, h: 600 } });

test('a crossing service and beam clash', () => {
  assert.equal(detect([svc('M1', 0, 2700), solid('S1', 0)]).length, 1);
});

test('same-discipline pairs are ignored', () => {
  const a = { id: 'M1', discipline: 'MEP', type: 'duct', aabb: { x: 0, y: 0, z: 0, w: 600, d: 600, h: 300 } };
  const b = { id: 'M2', discipline: 'MEP', type: 'duct', aabb: { x: 100, y: 0, z: 0, w: 600, d: 600, h: 300 } };
  assert.equal(detect([a, b]).length, 0);
});

test('the tolerance suppresses touching faces', () => {
  const s = svc('M1', 0, 2520);
  const b = { id: 'S1', discipline: 'STR', type: 'beam', aabb: { x: 0, y: 0, z: 2800, w: 6000, d: 300, h: 600 } };
  assert.equal(detect([s, b]).length, 0);
  assert.equal(detect([s, b], { tolerance: 5 }).length, 1);
});

test('a beam clash is hard, a wall clash is soft', () => {
  const wall = { id: 'A1', discipline: 'ARCH', type: 'wall', aabb: { x: 0, y: 0, z: 0, w: 4000, d: 150, h: 3300 } };
  assert.equal(detect([svc('M1', 0, 2700), solid('S1', 0)]).at(0).severity, 'hard');
  assert.equal(detect([svc('M1', 0, 1000), wall]).at(0).severity, 'soft');
});

test('a supplied index is reused, not rebuilt', () => {
  const els = [svc('M1', 0, 2700), solid('S1', 0)];
  const grid = buildIndex(els);
  const before = grid.stats.queries;
  detect(els, { index: grid });
  assert.ok(grid.stats.queries > before);
});

test('ids are sequential and stable across runs', () => {
  const els = [svc('M1', 0, 2700), solid('S1', 0), solid('S2', 300)];
  assert.deepEqual(detect(els).map((c) => c.id), detect(els).map((c) => c.id));
  assert.equal(detect(els).at(0).id, 'C-1');
});
