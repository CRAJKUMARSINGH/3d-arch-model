import test from 'node:test';
import assert from 'node:assert/strict';
import { furnishRoom, partitionsFor, doorsFor, interiors, resetIds } from '../server/lib/interiors.js';

const rect = (id, x, y, w, d, program) => ({
  id, name: id, program, area: w * d,
  poly: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + d }, { x, y: y + d }]
});

const plan = () => ({
  id: 'P', name: 'P',
  bbox: { x: 0, y: 0, w: 30000, d: 20000 },
  rooms: [
    rect('R1', 0, 0, 9000, 9000, 'office'),
    rect('R2', 9000, 0, 6000, 9000, 'retail'),
    rect('R3', 0, 9000, 15000, 3000, 'circulation'),
    rect('R4', 15000, 0, 8000, 12000, 'plant')
  ]
});

test('a circulation room receives no furniture', () => {
  resetIds();
  const room = plan().rooms[2];
  assert.equal(furnishRoom(room).length, 0);
});

test('an office is furnished inside its own bounds', () => {
  resetIds();
  const room = plan().rooms[0];
  const items = furnishRoom(room);
  assert.ok(items.length > 0);
  for (const f of items) {
    assert.ok(f.aabb.x >= room.poly[0].x && f.aabb.x + f.aabb.w <= room.poly[2].x);
    assert.equal(f.meta.room, 'R1');
  }
});

test('furniture keeps the circulation strip clear', () => {
  resetIds();
  const room = plan().rooms[0];
  for (const f of furnishRoom(room)) assert.ok(f.aabb.y + f.aabb.d <= room.poly[2].y - 899);
});

test('partitions are skipped between identical programs', () => {
  const p = plan();
  p.rooms.push(rect('R5', 15000, 12000, 8000, 8000, 'plant'));
  const parts = partitionsFor(p);
  assert.equal(parts.some((x) => x.meta.between.includes('R4') && x.meta.between.includes('R5')), false);
});

test('partitions are skipped on circulation edges', () => {
  const parts = partitionsFor(plan());
  for (const x of parts) assert.equal(x.meta.between.some((id) => id === 'R3'), false);
});

test('a partition is raised between differing programs', () => {
  const parts = partitionsFor(plan());
  assert.ok(parts.some((x) => x.meta.between.includes('R1') && x.meta.between.includes('R2')));
});

test('door leaf width follows the program', () => {
  const p = plan();
  const parts = partitionsFor(p);
  const doors = doorsFor(parts, p);
  const retail = doors.find((d) => d.meta.between.includes('R2'));
  assert.equal(retail.meta.leafW, 1200);
});

test('swing goes to the smaller room', () => {
  const p = plan();
  const doors = doorsFor(partitionsFor(p), p);
  const d = doors.find((x) => x.meta.between.includes('R1') && x.meta.between.includes('R2'));
  assert.equal(d.meta.room, 'R2');
});

test('a door sits inside its partition', () => {
  const p = plan();
  const parts = partitionsFor(p);
  const doors = doorsFor(parts, p);
  assert.equal(doors.length, parts.length);
  for (const d of doors) {
    const host = parts.find((x) => x.meta.between.join() === d.meta.between.join());
    assert.ok(d.aabb.x >= host.aabb.x - 1 && d.aabb.y >= host.aabb.y - 1);
  }
});

test('ids are unique across a full interior pass', () => {
  const out = interiors(plan());
  assert.equal(new Set(out.map((e) => e.id)).size, out.length);
});

test('a room filter limits furniture to the given rooms', () => {
  const out = interiors(plan(), 'archB', ['R1']);
  const furniture = out.filter((e) => e.type === 'furniture');
  assert.ok(furniture.some((e) => e.meta.room === 'R1'));
  assert.equal(furniture.some((e) => e.meta.room === 'R2'), false);
});

test('a partition is emitted once when the pair straddles two agents', () => {
  const a = interiors(plan(), 'archA', ['R1']);
  const b = interiors(plan(), 'archB', ['R2']);
  const keys = [...a, ...b].filter((e) => e.type === 'partition').map((e) => e.meta.between.join());
  assert.equal(new Set(keys).size, keys.length);
});
