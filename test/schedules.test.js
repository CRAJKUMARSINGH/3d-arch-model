import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../server/pipeline.js';
import { get as getFixture } from '../server/lib/fixtures/index.js';
import { windowSchedule, finishSchedule, equipmentSchedule } from '../server/lib/dims.js';
import { sheets } from '../server/lib/drawings.js';
import { stringsFor } from '../server/lib/i18n.js';

let demoPromise;
const demo = () => (demoPromise ??= new Promise((resolve, reject) => {
  runPipeline(getFixture('demo'), (t, d) => { if (t === 'done') resolve(d); }).catch(reject);
}));

test('the glazing schedule lists one line per glazed opening', async () => {
  const { model } = await demo();
  const { rows } = windowSchedule(model.elements);
  const openings = model.elements.filter((e) => e.type === 'window' || e.type === 'storefront');
  assert.equal(rows.length, openings.length);
  assert.ok(rows.length > 0, 'the demo plate has retail frontages to schedule');
  for (const r of rows) {
    assert.ok(r.ref, 'every opening is referenced');
    assert.match(r.size, /×/, 'every opening is sized');
    assert.ok(r.sill !== undefined && r.sill !== null, 'every opening records its sill height');
  }
});

test('the finishes schedule lists one line per room finish', async () => {
  const { model } = await demo();
  const { rows } = finishSchedule(model.elements, model.plan);
  const finishes = model.elements.filter((e) => e.type === 'finish');
  assert.equal(rows.length, finishes.length);
  assert.ok(rows.length > 0, 'the model carries a floor finish per room');
  for (const r of rows) {
    assert.ok(r.room && r.room !== '—', 'every finish names its room');
    assert.ok(r.system, 'every finish names its system');
    assert.ok(Number(r.area) > 0, 'every finish measures its area');
  }
});

test('the equipment schedule lists one line per kit item', async () => {
  const { model } = await demo();
  const { rows } = equipmentSchedule(model.elements);
  const kit = model.elements.filter((e) => e.type === 'furniture');
  assert.equal(rows.length, kit.length);
  assert.ok(rows.length > 0, 'the interiors pass places kit to schedule');
  for (const r of rows) {
    assert.ok(r.ref && r.kind, 'every item carries a reference and a kind');
  }
});

test('the issue set gains the schedules without losing a sheet', async () => {
  const done = await demo();
  assert.deepEqual(done.drawings.map((d) => d.no),
    ['C-001', 'A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'W-701', 'F-601', 'E-801', 'Q-401']);
  for (const d of done.drawings) {
    assert.ok(d.name && d.title, `sheet ${d.no} needs a name and title`);
    assert.ok(d.svg && d.svg.includes('<svg'), `sheet ${d.no} needs renderable SVG`);
  }
});

test('a revision cloud sits on the sheet it revises, and nowhere else', async () => {
  const { model } = await demo();
  const drawn = sheets(model, model.plan, { open: [], revFor: (no) => (no === 'A-101' ? 'B' : 'A') });
  const revised = drawn.find((d) => d.no === 'A-101');
  const plain = drawn.find((d) => d.no === 'S-201');
  assert.equal(revised.rev, 'B');
  assert.ok(revised.svg.includes(stringsFor().revCloud), 'the revised sheet carries a revision cloud');
  assert.ok(!plain.svg.includes(stringsFor().revCloud), 'a sheet still at revision A carries no cloud');
});

test('every drawing sheet carries a storey key plan', async () => {
  const { model } = await demo();
  const drawn = sheets(model, model.plan, { open: [] });
  for (const no of ['C-001', 'A-101', 'A-102', 'S-201', 'M-301']) {
    const sheet = drawn.find((d) => d.no === no);
    assert.ok(sheet.svg.includes(stringsFor().keyPlan), `${no} needs a key plan`);
  }
});
