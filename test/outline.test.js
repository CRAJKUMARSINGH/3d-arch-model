import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../server/lib/geom.js';
import { polygonElement } from '../server/lib/model.js';
import { takeoff } from '../server/lib/boq.js';

const L = [{ x: 0, y: 0 }, { x: 8000, y: 0 }, { x: 8000, y: 3000 }, { x: 3000, y: 3000 }, { x: 3000, y: 8000 }, { x: 0, y: 8000 }];

test('inset of an L stays inside the L', () => {
  const inner = G.inset(L, 100);
  assert.ok(G.areaOf(inner) < G.areaOf(L));
  for (const p of inner) assert.ok(G.pointInPolygon(p, L) || G.pointInPolygon({ x: p.x + 1, y: p.y + 1 }, L));
});

test('insetSafe falls back when the ring would collapse', () => {
  const thin = [{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 300 }, { x: 0, y: 300 }];
  assert.deepEqual(G.insetSafe(thin, 400), thin);
});

test('polygon element stores true area, not bbox area', () => {
  const el = polygonElement({ discipline: 'ARCH', type: 'ceiling', poly: L, z: 2700, h: 20 });
  assert.equal(el.area, 8000 * 3000 + 3000 * 5000);
  assert.equal(el.aabb.w, 8000);
});

test('holes are subtracted from the area', () => {
  const el = polygonElement({
    discipline: 'ARCH', type: 'ceiling', poly: L, z: 2700, h: 20,
    holes: [[{ x: 1000, y: 1000 }, { x: 1000, y: 2000 }, { x: 2000, y: 2000 }, { x: 2000, y: 1000 }]]
  });
  assert.equal(el.area, 39000000 - 1000000);
});

test('takeoff prices the outline area', () => {
  const el = polygonElement({ discipline: 'ARCH', type: 'ceiling', poly: L, z: 2700, h: 20 });
  const boq = takeoff([el]);
  assert.ok(Math.abs(boq.rows[0].qty - 39 * 1.1) < 0.01);
});
