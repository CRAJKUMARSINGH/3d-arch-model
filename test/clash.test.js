import test from 'node:test';
import assert from 'node:assert/strict';
import { detect, buildIndex } from '../server/lib/clash.js';
import { runPipeline } from '../server/pipeline.js';
import { mallPlan } from '../server/lib/fixtures/mall.js';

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

test('same-discipline hosts are never candidates', () => {
  const near = { id: 'X1', discipline: 'MEP', type: 'beam', aabb: { x: 0, y: 0, z: 2800, w: 6000, d: 1200, h: 600 } };
  const els = [svc('M1', 0, 2700), solid('S1', 0), near];
  const grid = buildIndex(els);
  assert.equal(detect(els, { index: grid }).length, 1);
  assert.equal(grid.stats.byPair['MEP>MEP'], undefined);
});

test('agent tags share one discipline bucket', () => {
  const els = [svc('M1', 0, 2700),
    solid('S1', 0),
    { id: 'A1', discipline: 'archA', type: 'wall', aabb: { x: -200, y: -200, z: 2600, w: 1200, d: 1200, h: 3300 } },
    { id: 'A2', discipline: 'archB', type: 'partition', aabb: { x: -200, y: -200, z: 2600, w: 1200, d: 1200, h: 3300 } }
  ];
  const grid = buildIndex(els);
  assert.equal(detect(els, { index: grid }).length, 3);
  assert.deepEqual(Object.keys(grid.stats.byPair), ['MEP>STR', 'MEP>ARCH']);
});

test('candidates stay under the pair ceiling at plate scale', () => {
  const duct = svc('M1', 0, 2700);
  const els = [duct,
    solid('near-str', 0),
    { id: 'near-arch', discipline: 'ARCH', type: 'wall', aabb: { x: -200, y: -200, z: 2600, w: 1200, d: 1200, h: 3300 } }
  ];

  // A plate's worth of far-away hosts: if detection scanned them all, the
  // candidate count would be ~240 instead of the handful the cells hold.
  for (let i = 0; i < 240; i++) {
    els.push({
      id: `far-${i}`,
      discipline: i % 2 ? 'ARCH' : 'STR',
      type: i % 2 ? 'wall' : 'column',
      aabb: { x: 100000 + (i % 24) * 8000, y: Math.floor(i / 24) * 8000, z: 0, w: 4000, d: 4000, h: 3600 }
    });
  }

  const grid = buildIndex(els);
  detect(els, { index: grid });

  assert.ok(grid.stats.candidates >= 2, `expected real candidates, got ${grid.stats.candidates}`);
  assert.ok(grid.stats.candidates <= 8, `candidate ceiling breached: ${grid.stats.candidates}`);
  const pairs = Object.keys(grid.stats.byPair);
  assert.ok(pairs.includes('MEP>STR') && pairs.includes('MEP>ARCH'), `pairs seen: ${pairs.join(', ')}`);
  assert.equal(Object.values(grid.stats.byPair).reduce((s, v) => s + v, 0), grid.stats.candidates);
});

// Week 14: the same ceiling, measured on the real mall plate rather than a
// hand-built scene. Detection cost is bounded by the service's own cells, so a
// 500+ element plate still touches only a few hundred solid candidates.
test('the mall plate stays inside its detection budget', async () => {
  let stats = null;
  let elements = 0;
  await runPipeline(mallPlan(), (type, data) => {
    if (type === 'clash:found') stats = { ...data.stats, byPair: { ...data.stats.byPair } };
    if (type === 'done') elements = data.elements;
  });

  assert.ok(stats, 'the run must report its detection stats');
  assert.ok(elements > 400, `mall plate is smaller than expected: ${elements}`);
  assert.ok(stats.queries <= elements, `one query per service expected, got ${stats.queries} for ${elements} elements`);
  assert.ok(stats.candidates <= 500, `candidate budget breached: ${stats.candidates}`);
  assert.equal(Object.values(stats.byPair).reduce((s, v) => s + v, 0), stats.candidates, 'byPair must sum to candidates');
  for (const pair of Object.keys(stats.byPair)) {
    const [a, b] = pair.split('>');
    assert.notEqual(a, b, `same-discipline pair was queried: ${pair}`);
  }
});
