import test from 'node:test';
import assert from 'node:assert/strict';
import { mallPlan } from '../server/lib/fixtures/mall.js';
import { clinicPlan } from '../server/lib/fixtures/clinic.js';
import { get, list } from '../server/lib/fixtures/index.js';
import { PROGRAM_DOOR } from '../server/lib/model.js';

const PROGRAMS = new Set(Object.keys(PROGRAM_DOOR));

const overlaps = (a, b) => {
  const ax = a.poly.map((q) => q.x), ay = a.poly.map((q) => q.y);
  const bx = b.poly.map((q) => q.x), by = b.poly.map((q) => q.y);
  const ox = Math.min(Math.max(...ax), Math.max(...bx)) - Math.max(Math.min(...ax), Math.min(...bx));
  const oy = Math.min(Math.max(...ay), Math.max(...by)) - Math.max(Math.min(...ay), Math.min(...by));
  return ox > 0 && oy > 0;
};

test('the mall tiles its own bounding box exactly', () => {
  const p = mallPlan();
  const area = p.rooms.reduce((s, r) => s + r.area, 0);
  assert.equal(area, p.bbox.w * p.bbox.d);
});

test('no two mall rooms overlap', () => {
  const p = mallPlan();
  for (let i = 0; i < p.rooms.length; i++) {
    for (let j = i + 1; j < p.rooms.length; j++) {
      assert.equal(overlaps(p.rooms[i], p.rooms[j]), false, `${p.rooms[i].id} × ${p.rooms[j].id}`);
    }
  }
});

test('every mall room carries a known program and a unique id', () => {
  const p = mallPlan();
  assert.equal(new Set(p.rooms.map((r) => r.id)).size, p.rooms.length);
  for (const r of p.rooms) assert.ok(PROGRAMS.has(r.program), `${r.id} has ${r.program}`);
});

test('the mall contains exactly one corridor', () => {
  assert.equal(mallPlan().rooms.filter((r) => r.program === 'circulation').length, 1);
});

test('mall grid lines span the plate at 8000 centres', () => {
  const p = mallPlan();
  assert.equal(p.gridLines[0], 0);
  assert.equal(p.gridLines.at(-1), p.bbox.w);
  assert.equal(p.gridLines.length, p.bbox.w / 8000 + 1);
});

test('the clinic tiles its own bounding box exactly', () => {
  const p = clinicPlan();
  assert.equal(p.rooms.reduce((s, r) => s + r.area, 0), p.bbox.w * p.bbox.d);
});

test('the clinic has no overlapping rooms', () => {
  const p = clinicPlan();
  for (let i = 0; i < p.rooms.length; i++) {
    for (let j = i + 1; j < p.rooms.length; j++) {
      assert.equal(overlaps(p.rooms[i], p.rooms[j]), false, `${p.rooms[i].id} × ${p.rooms[j].id}`);
    }
  }
});

test('the clinic carries a wet and plant heavy mix', () => {
  const p = clinicPlan();
  assert.ok(p.rooms.filter((r) => r.program === 'wet').length >= 2);
  assert.ok(p.rooms.filter((r) => r.program === 'plant').length >= 2);
});

test('the clinic ids are unique and programs known', () => {
  const p = clinicPlan();
  assert.equal(new Set(p.rooms.map((r) => r.id)).size, p.rooms.length);
  for (const r of p.rooms) assert.ok(PROGRAMS.has(r.program));
});

test('the registry lists labelled fixtures in order', () => {
  assert.deepEqual(list().map((f) => f.id), ['demo', 'clinic', 'mall', 'stack']);
  for (const f of list()) assert.ok(f.label.length > 0);
  assert.equal(get('mall').id, 'MALL-01');
  assert.equal(get('clinic').id, 'CLINIC-01');
  assert.equal(get('nope'), null);
});
