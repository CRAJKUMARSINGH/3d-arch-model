---
week: 09
branch: w09-takeoff
gate: npm test && npm run compare
depends: 08
closes: [B-09, B-15, B-16]
---

## Objective

Quantities measured off the resolved geometry, priced from the brief. CSV, XLSX,
DXF out, BCF out, PDF issue set.

## Test first — `test/boq.test.js`

```js
test('the rows tie out to the total exactly', () => {
  const boq = takeoff(demoPlan(), []);
  const sum = boq.rows.reduce((n, r) => n + r.qty * r.rate, 0);
  assert.equal(Math.round(sum * 100) / 100, boq.total);
});

test('quantities come off geometry, not from a table', () => {
  const plan = demoPlan();
  const wall = { id: 'W1', family: 'architecture', type: 'partition', box: { x: 0, y: 0, z: 0, w: 5000, d: 100, h: 3000 } };
  const boq = takeoff(plan, [wall]);
  const row = boq.rows.find((r) => r.code === 'PT-01');
  assert.ok(row.qty > 0);
});

test('a resolved element is measured in its resolved position', () => {
  const el = { id: 'W1', family: 'architecture', type: 'partition', box: { x: 0, y: 0, z: 0, w: 1000, d: 100, h: 3000 } };
  const a = takeoff(demoPlan(), [el]).total;
  el.box = { ...el.box, w: 2000 };
  assert.ok(takeoff(demoPlan(), [el]).total > a);
});
```

## Files

**`server/lib/boq.js`** — `RATES` keyed by element type from `plan.rates` with defaults, `takeoff` measuring area for partitions, length for duct and pipe, count for doors and desks, and `toCsv`/`toXlsx`.

**`server/lib/dxf-out.js`**, **`server/lib/bcf.js`**, **`scripts/sheets-pdf.js`** — one function each; the BCF is a `bcfzip` with one topic, markup and viewpoint per open exception.

## Gate

`npm test && npm run compare`. Routes: `/boq.csv`, `/boq.xlsx`, `/sheets.dxf`, `/clashes.bcf`, `/sheets.pdf`.

## Done when

The CSV opens in a spreadsheet, the BCF opens in a BIM tool, and the total ties out.
