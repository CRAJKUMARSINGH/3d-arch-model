import test from 'node:test';
import assert from 'node:assert/strict';
import { list as listFixtures, get as getFixture } from '../server/lib/fixtures/index.js';
import { runPipeline } from '../server/pipeline.js';
import { buildPath } from '../server/lib/walkthrough.js';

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

    // Workflow 2: six titled sheets, each with drawable SVG.
    const nos = done.drawings.map((d) => d.no);
    assert.deepEqual(nos, ['A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'Q-401']);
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
