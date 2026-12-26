import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { list as listFixtures, get as getFixture } from '../server/lib/fixtures/index.js';
import { runPipeline } from '../server/pipeline.js';
import { buildPath } from '../server/lib/walkthrough.js';
import { demoPlan } from '../server/lib/plan.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// The five example pages render straight from the pipeline's done payload and
// from buildPath. This is the cold-load gate: every artefact a page can show
// must be non-empty for every fixture the fixture picker offers.
for (const fixture of listFixtures()) {
  test(`example artefacts are non-empty for fixture ${fixture.id}`, async () => {
    const plan = getFixture(fixture.id);
    assert.ok(plan, 'fixture must build a plan');
    // The client-side plan projection reads exactly these fields.
    assert.ok(plan.bbox && plan.bbox.w > 0 && plan.bbox.d > 0, 'plan needs a bbox for the SVG');
    assert.ok(Array.isArray(plan.rooms) && plan.rooms.length > 0, 'plan needs rooms');
    assert.ok(Array.isArray(plan.gridLines), 'plan needs grid lines');

    const done = await new Promise((resolve, reject) => {
      runPipeline(plan, (event, payload) => { if (event === 'done') resolve(payload); })
        .catch(reject);
    });

    // Shared wiring on every example page.
    assert.ok(done.elements > 0, 'workflow 1 needs elements to draw');
    assert.ok(done.model.counts && Object.keys(done.model.counts).length === 6, 'six agents must report counts');
    assert.ok(done.clashes >= done.open, 'open clashes cannot exceed clashes found');
    assert.equal(done.resolved, done.clashes - done.open);

    // Workflow 2: the coordination plan plus nine titled sheets, each with drawable SVG.
    const nos = done.drawings.map((d) => d.no);
    assert.deepEqual(nos, ['C-001', 'A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'W-701', 'F-601', 'E-801', 'Q-401']);
    for (const d of done.drawings) {
      assert.ok(d.name && d.title, `sheet ${d.no} needs a name and title`);
      assert.ok(d.svg && d.svg.includes('<svg'), `sheet ${d.no} needs renderable SVG`);
    }

    // Workflow 3: the interiors layer must place kit elements.
    const kit = done.model.elements.filter((e) =>
      ['furniture', 'partition', 'door', 'finish', 'storefront'].includes(e.type));
    assert.ok(kit.length > 0, 'workflow 3 needs interior elements');

    // Workflow 5: a measured bill whose rows reconcile.
    assert.ok(done.boq.rows.length > 0, 'workflow 5 needs BOQ rows');
    for (const r of done.boq.rows) {
      assert.ok(Math.abs(r.qty * r.rate - r.total) < 0.05, `row ${r.code} does not multiply out`);
    }
    assert.ok(Math.abs(done.boq.subtotal + done.boq.contingency - done.boq.total) < 0.05);
    assert.equal(done.boqTotal, done.boq.total);
  });

  test(`the walkthrough example builds a camera path for fixture ${fixture.id}`, () => {
    const path = buildPath(getFixture(fixture.id));
    assert.ok(path.points.length >= 2, 'the camera path needs at least two points');
    assert.equal(path.keyframes.length, path.points.length, 'one keyframe per camera point');
    assert.ok(path.manifest.waypoints >= 2, 'the manifest must report its waypoints');
    assert.ok(path.manifest.lengthM > 0 && path.manifest.durationS > 0);
    for (const p of path.points) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
    }
  });
}

// Week 7 B-13: the walkthrough eye height follows the program you are walking
// through (circulation vs atrium), the walk dwells at interior decision points,
// and it eases down through corners so a cornered route takes longer than a
// straight route of the same leg lengths.
const walkRoom = (id, program, cx, cy, half = 1200) => ({
  id, program,
  poly: [
    { x: cx - half, y: cy - half },
    { x: cx + half, y: cy - half },
    { x: cx + half, y: cy + half },
    { x: cx - half, y: cy + half }
  ]
});
const walkPlate = (rooms) => ({ bbox: { x: 0, y: 0, w: 200000, d: 200000 }, void: 0, rooms });

test('the walkthrough eye follows the program, dwells and eases through corners (B-13)', () => {
  // The demo plate's walkable rooms are both atria, so the eye is a uniform
  // 1780 even though the manifest reports the 1650 base eye.
  const demo = buildPath(demoPlan());
  assert.equal(demo.manifest.eyeMm, 1650);
  assert.deepEqual([...new Set(demo.points.map((p) => p.z))], [1780]);

  // A mixed plate: a corridor between two atria must take both eye heights.
  const mixed = buildPath(walkPlate([
    walkRoom('R1', 'circulation', 0, 0),
    walkRoom('R2', 'atrium', 50000, 0),
    walkRoom('R3', 'atrium', 100000, 0)
  ]));
  assert.deepEqual([...new Set(mixed.points.map((p) => p.z))].sort((a, b) => a - b), [1650, 1780],
    'the eye must step between the circulation and atrium heights');
  assert.equal(mixed.manifest.waypoints, 3);
  assert.equal(mixed.manifest.dwells, 1, 'the single interior waypoint is a dwell');

  // The timeline starts at zero, never runs backwards, and lands on the
  // reported duration, with one keyframe per camera point.
  assert.equal(mixed.keyframes.length, mixed.points.length);
  const ts = mixed.keyframes.map((k) => k.t);
  assert.equal(ts[0], 0);
  for (let i = 1; i < ts.length; i++) assert.ok(ts[i] >= ts[i - 1], `t went backwards at keyframe ${i}`);
  assert.ok(Math.abs(ts[ts.length - 1] - mixed.manifest.durationS) <= 0.05, 'the walk must end on its reported duration');
  for (const k of mixed.keyframes) {
    assert.ok(Number.isFinite(k.look.x) && Number.isFinite(k.look.y) && Number.isFinite(k.look.z));
  }

  // Corner easing: the demo walk has no dwell, so the only thing that can make
  // its pace vary is the corner weighting. The time it spends per millimetre
  // through a corner is strictly greater than on a straight, so the walk eases
  // rather than running at a constant speed.
  assert.equal(demo.manifest.dwells, 0, 'the demo walk has no dwell, so pace varies on geometry alone');
  const pace = [];
  for (let i = 0; i < demo.keyframes.length - 1; i++) {
    const a = demo.keyframes[i].at;
    const b = demo.keyframes[i + 1].at;
    const len = Math.hypot(a.x - b.x, a.y - b.y);
    if (len > 0) pace.push((demo.keyframes[i + 1].t - demo.keyframes[i].t) / len);
  }
  assert.ok(Math.max(...pace) > Math.min(...pace) * 1.5, 'the walk must slow through its corners');
});

// Week 3 (C-04, G-08): each of the five example pages is presented as the ad's
// "Workflow Example #N" and states, in its own words, which catalogue example it
// answers and which real artefact proves it.
const CATALOGUE_EXAMPLE = {
  '1-massing': ['Workflow Example #1', 'AI visualisation from images', 'Workflow Example #2', 'CAD → BIM model'],
  '2-documentation': ['Workflow Example #4', 'PSD file created using Claude Code', 'under 20 minutes'],
  '3-interiors': ['Workflow Example #3', 'interior archviz walkthrough'],
  '4-walkthrough': ['Workflow Example #5', 'Video output using Claude Code + xfigura'],
  '5-boq': ['Simplify BOQ And Projects']
};

test('every example page names the catalogue example it answers', () => {
  for (const [name, needles] of Object.entries(CATALOGUE_EXAMPLE)) {
    const html = read(`public/examples/${name}.html`);
    assert.ok(html.includes('class="catalogue"'), `${name} needs a catalogue block`);
    assert.ok(html.includes('<b>Proved by:</b>'), `${name} must state the artefact that proves it`);
    for (const needle of needles) {
      assert.ok(html.includes(needle), `${name} must name the catalogue text: ${needle}`);
    }
  }
});

test('the examples index presents the offer\'s Workflow Example #1–#5', () => {
  const index = read('public/examples/index.html');
  assert.ok(index.includes('Workflow Example #1–#5'), 'the index must present "Workflow Example #1–#5"');
  for (const n of ['#1', '#2', '#3', '#4', '#5']) {
    assert.ok(index.includes(`Workflow Example ${n}`), `the index must list Workflow Example ${n}`);
  }
});
