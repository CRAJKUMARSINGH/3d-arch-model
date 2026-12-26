import test from 'node:test';
import assert from 'node:assert/strict';
import { horizontalChain, verticalChain, dimensionSet, doorTags, doorSchedule } from '../server/lib/dims.js';

const project = (x, y) => [x / 100, y / 100];
const door = (id, room, w) => ({ id, type: 'door', aabb: { x: 0, y: 0, z: 0, w, d: 100, h: 2100 }, meta: { room, swing: 'single' } });

test('a chain prints one gap value per real segment', () => {
  const svg = horizontalChain([0, 6000, 12000], 0, 50, project);
  assert.equal((svg.match(/<text/g) || []).length, 2);
  assert.match(svg, />6000</);
});

test('short segments are dropped from the text run', () => {
  assert.equal((horizontalChain([0, 400, 12000], 0, 50, project).match(/<text/g) || []).length, 1);
});

test('vertical chain rotates its text', () => {
  assert.match(verticalChain([0, 6000], 0, 20, project), /rotate\(-90/);
});

test('dimension set emits four chains plus the overall note', () => {
  const svg = dimensionSet({ x: 0, y: 0, w: 30000, d: 24000 }, [12000], project);
  assert.ok((svg.match(/stroke="#111"/g) || []).length >= 8);
  assert.match(svg, /Overall 30000 × 24000/);
  assert.match(svg, /Do not scale/);
});

test('door tags are sequential and written back', () => {
  const els = [door('D1', 'R1', 900), door('D2', 'R2', 900), door('D3', 'R3', 1200)];
  const out = doorTags(els, project);
  assert.equal(out.count, 3);
  assert.deepEqual(els.map((e) => e.meta.tag), ['D-01', 'D-02', 'D-03']);
});

test('schedule rates by room program and counts every door', () => {
  const plan = { rooms: [{ id: 'R1', program: 'wet' }, { id: 'R2', program: 'office' }] };
  const out = doorSchedule([door('D1', 'R1', 900), door('D2', 'R2', 900)], plan);
  assert.equal(out.count, 2);
  assert.equal(out.rows[0].rating, 'FD60S');
  assert.equal(out.rows[1].rating, 'FD30');
});

test('a door across a compartment line takes the stricter rating', () => {
  const plan = { rooms: [{ id: 'R1', program: 'office' }, { id: 'R2', program: 'plant' }] };
  const d = {
    id: 'D1', type: 'door',
    aabb: { x: 0, y: 0, z: 0, w: 900, d: 100, h: 2100 },
    meta: { room: 'R1', between: ['R1', 'R2'], programs: ['office', 'plant'] }
  };
  const out = doorSchedule([d], plan);
  assert.equal(out.rows[0].rating, 'FD60S');

  const fromSides = { ...d, meta: { room: 'R1', between: ['R1', 'R2'] } };
  assert.equal(doorSchedule([fromSides], plan).rows[0].rating, 'FD60S');
});

test('two low-rated sides stay low', () => {
  const plan = { rooms: [{ id: 'R1', program: 'office' }, { id: 'R2', program: 'retail' }] };
  const d = {
    id: 'D1', type: 'door',
    aabb: { x: 0, y: 0, z: 0, w: 900, d: 100, h: 2100 },
    meta: { room: 'R1', between: ['R1', 'R2'], programs: ['office', 'retail'] }
  };
  assert.equal(doorSchedule([d], plan).rows[0].rating, 'FD30');
});
