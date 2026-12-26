import test from 'node:test';
import assert from 'node:assert/strict';
import { takeoff, toCsv, toXlsx } from '../server/lib/boq.js';
import { readXlsx } from '../server/lib/xlsx.js';
import { polygonElement } from '../server/lib/model.js';
import { routeAabb, bendCount } from '../server/lib/route.js';

const wall = (w, h = 3300) => ({ discipline: 'ARCH', type: 'wall', aabb: { x: 0, y: 0, z: 0, w, d: 150, h } });

const PROFILE = { w: 0, d: 600, h: 300 };
const run = (route) => ({ discipline: 'MEP', type: 'duct', route, profile: PROFILE, aabb: routeAabb(route, PROFILE) });
const straight = [{ x: 0, y: 0, z: 2850 }, { x: 4000, y: 0, z: 2850 }];
const jog = (id) => [
  { x: 0, y: id * 4000, z: 2850 },
  { x: 0, y: id * 4000 + 300, z: 2850 },
  { x: 4000, y: id * 4000 + 300, z: 2850 },
  { x: 4000, y: id * 4000, z: 2850 }
];

test('quantities come from geometry', () => {
  const boq = takeoff([wall(4000)]);
  assert.equal(boq.rows[0].unit, 'm2');
  assert.ok(boq.rows[0].qty > 13);
});

test('waste is applied to the measured quantity', () => {
  const boq = takeoff([wall(4000)]);
  assert.equal(boq.rows[0].qty, +(13.2 * 1.08).toFixed(2));
});

test('contingency is exactly ten percent of subtotal', () => {
  const boq = takeoff([wall(4000), wall(8000)]);
  assert.equal(boq.contingency, +(boq.subtotal * 0.1).toFixed(2));
  assert.equal(boq.total, +(boq.subtotal + boq.contingency).toFixed(2));
});

test('total is the sum of the rows', () => {
  const boq = takeoff([wall(4000), wall(8000)]);
  assert.equal(boq.subtotal, +boq.rows.reduce((s, r) => s + r.total, 0).toFixed(2));
});

test('every row is priced at its own rate', () => {
  for (const row of takeoff([wall(4000), wall(8000)]).rows) {
    assert.equal(row.total, +(row.qty * row.rate).toFixed(2));
  }
});

test('a multiplier scales the rate, not the quantity', () => {
  const plain = takeoff([wall(4000)]);
  const loaded = takeoff([wall(4000)], { multiplier: 1.45 });
  assert.equal(loaded.rows[0].qty, plain.rows[0].qty);
  assert.equal(loaded.rows[0].rate, +(plain.rows[0].rate * 1.45).toFixed(2));
  assert.equal(loaded.multiplier, 1.45);
});

test('a polygon element is priced on its outline area, not its box', () => {
  const L = [{ x: 0, y: 0 }, { x: 8000, y: 0 }, { x: 8000, y: 3000 }, { x: 3000, y: 3000 }, { x: 3000, y: 8000 }, { x: 0, y: 8000 }];
  const el = polygonElement({ discipline: 'ARCH', type: 'ceiling', poly: L, z: 2700, h: 20 });
  assert.ok(Math.abs(takeoff([el]).rows[0].qty - 39 * 1.1) < 0.05);
});

test('rows sort by code so two runs agree', () => {
  const boq = takeoff([wall(4000), { discipline: 'MEP', type: 'duct', aabb: { x: 0, y: 0, z: 2700, w: 4000, d: 600, h: 300 } }]);
  assert.deepEqual(boq.rows.map((r) => r.code), [...boq.rows.map((r) => r.code)].sort());
});

test('an element type with no rate is skipped', () => {
  assert.equal(takeoff([{ discipline: 'FFE', type: 'unobtainium', aabb: { x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 } }]).rows.length, 0);
});

test('every row is priced at the fixture basis', async () => {
  const { get } = await import('../server/lib/fixtures/index.js');
  const { runPipeline } = await import('../server/pipeline.js');

  let done = null;
  await runPipeline(get('clinic'), (t, d) => { if (t === 'done') done = d; });

  assert.equal(done.boq.multiplier, 1.45);
  for (const row of done.boq.rows) {
    assert.equal(+row.total.toFixed(2), +(row.qty * row.rate).toFixed(2));
  }
});

// B-09: fittings are priced off the same centreline as the run itself. Each
// interior vertex of a route is a bend, so a plate of straight and jogged runs
// charges exactly as many duct bends as the routes carry.
test('a duct bend fitting is charged per route bend and the row reconciles', () => {
  const elements = [run(straight), run(jog(1)), run(jog(2))];
  const bends = elements.reduce((s, e) => s + bendCount(e.route), 0);
  assert.equal(bends, 4, 'a straight run bends zero times, each jog bends twice');

  const boq = takeoff(elements);
  const bend = boq.rows.find((r) => r.code === '07.20');

  assert.ok(bend, 'the takeoff must include a duct bend line');
  assert.equal(bend.type, 'duct-bend');
  assert.equal(bend.unit, 'ea');
  assert.equal(bend.qty, bends);
  assert.equal(bend.total, +(bend.qty * bend.rate).toFixed(2));
});

test('a plate of straight runs is never charged a fitting', () => {
  const boq = takeoff([run(straight)]);
  assert.equal(boq.rows.some((r) => r.code === '07.20'), false);
});

// B-15: every priced line carries the material/labour/plant split it was built
// from, the takeoff rolls those up, and the preliminaries ride as their own
// percentage line so the bill reads like a contractor's.
test('every line splits into material, labour and plant that sum to its total', () => {
  const boq = takeoff([wall(4000), run(straight), run(jog(1))]);
  assert.ok(boq.rows.length >= 3);
  for (const r of boq.rows) {
    assert.equal(+(r.material + r.labour + r.plant).toFixed(2), r.total, `${r.code} split must add up to its total`);
  }
});

test('the takeoff rolls labour, plant and material up from its lines', () => {
  const boq = takeoff([wall(4000), run(straight)]);
  for (const k of ['material', 'labour', 'plant']) {
    assert.equal(boq[k], +boq.rows.reduce((s, r) => s + r[k], 0).toFixed(2), `${k} must be the sum of its lines`);
  }
});

test('preliminaries are a percentage line of the measured works', () => {
  const boq = takeoff([wall(4000), wall(8000)]);
  const prelim = boq.rows.find((r) => r.type === 'preliminaries');
  assert.ok(prelim, 'the takeoff must carry a preliminaries line');
  assert.equal(prelim.unit, '%');
  assert.ok(prelim.pct > 0 && prelim.pct < 100, 'the preliminaries line must be a sensible percentage');
  assert.equal(boq.preliminaries.amount, prelim.total);

  const works = +(boq.subtotal - prelim.total).toFixed(2);
  assert.equal(prelim.total, +(works * (prelim.pct / 100)).toFixed(2), 'preliminaries must be the stated percentage of the works');
});

// B-16: the bill serialises to CSV and XLSX and, parsed back, reconciles to the
// same subtotal and total the model produced.
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
};

const HEAD = ['CODE', 'DESCRIPTION', 'UNIT', 'QTY', 'RATE', 'MATERIAL', 'LABOUR', 'PLANT', 'TOTAL'];
const reconcile = (grid, boq) => {
  const [head, ...body] = grid;
  assert.deepEqual(head, HEAD);
  const items = body.filter((r) => r[0]);
  const totalRow = body.find((r) => r[1] === 'Total');
  assert.ok(totalRow, 'the bill must end with a total line');
  assert.equal(+totalRow[8], boq.total, 'the total line must reconcile to the model total');
  assert.equal(+items.reduce((s, r) => s + Number(r[8]), 0).toFixed(2), boq.subtotal, 'the lines must reconcile to the subtotal');
};

test('the CSV export round-trips and reconciles to the model total', () => {
  const boq = takeoff([wall(4000), wall(8000), run(jog(1))]);
  reconcile(parseCsv(toCsv(boq)), boq);
});

test('the XLSX export round-trips and reconciles to the model total', () => {
  const boq = takeoff([wall(4000), wall(8000), run(jog(1))]);
  reconcile(readXlsx(toXlsx(boq)), boq);
});
