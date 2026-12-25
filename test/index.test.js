import test from 'node:test';
import assert from 'node:assert/strict';
import { GridIndex } from '../server/lib/index.js';

const el = (id, x, y, w = 1000, d = 1000) => ({ id, aabb: { x, y, w, d, z: 0, h: 100 } });

test('a query returns only elements in overlapping cells', () => {
  const grid = new GridIndex();
  grid.insert(el('a', 0, 0));
  grid.insert(el('b', 90000, 90000));
  const hit = [...grid.query({ x: 0, y: 0, w: 1000, d: 1000 })].map((e) => e.id);
  assert.deepEqual(hit, ['a']);
});

test('an element spanning cells is found from either cell', () => {
  const grid = new GridIndex();
  grid.insert(el('wide', 1000, 0, 8000, 500));
  const wide = [...grid.map.values()][0].values().next().value;
  assert.equal(grid.query({ x: 100, y: 100, w: 100, d: 100 }).has(wide), true);
  assert.equal(grid.query({ x: 8500, y: 100, w: 100, d: 100 }).size, 1);
});

test('duplicates are collapsed across shared cells', () => {
  const grid = new GridIndex();
  grid.insert(el('span', 1500, 1500, 4000, 4000));
  assert.equal(grid.query({ x: 0, y: 0, w: 9000, d: 9000 }).size, 1);
});

test('the filter runs before the element enters the result', () => {
  const grid = new GridIndex();
  grid.insert({ ...el('s', 0, 0), type: 'slab' });
  grid.insert({ ...el('c', 0, 0), type: 'column' });
  const hits = [...grid.query({ x: 0, y: 0, w: 1000, d: 1000 }, (e) => e.type === 'column')];
  assert.deepEqual(hits.map((e) => e.id), ['c']);
});

test('refresh moves an element to its new cells', () => {
  const grid = new GridIndex();
  const e = el('m', 0, 0);
  grid.insert(e);
  e.aabb.x = 50000;
  grid.refresh(e);
  assert.equal(grid.query({ x: 0, y: 0, w: 1000, d: 1000 }).size, 0);
  assert.equal(grid.query({ x: 50000, y: 0, w: 1000, d: 1000 }).size, 1);
});

test('remove clears every bucket the element occupied', () => {
  const grid = new GridIndex();
  const e = el('r', 0, 0, 6000, 6000);
  grid.insert(e);
  grid.remove(e);
  assert.equal(grid.query({ x: 0, y: 0, w: 9000, d: 9000 }).size, 0);
  assert.equal(grid.map.size, 0);
});
