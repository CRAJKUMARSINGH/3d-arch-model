---
week: 03
branch: w03-geometry
gate: npm test
depends: 02
closes: [B-07]
---

## Objective

Rooms that tile the plate exactly, a column grid on the plate, and one bbox helper
the rest of the engine uses.

## Test first — `test/geom.test.js`

```js
test('rooms tile the plate with no gap and no overlap', () => {
  const plan = demoPlan();
  const rooms = layout(plan);
  const area = rooms.reduce((n, r) => n + r.bbox.w * r.bbox.d, 0);
  assert.equal(area, plan.plate.w * plan.plate.d);
  for (const r of rooms) assert.ok(r.bbox.w > 0 && r.bbox.d > 0);
});

test('columns sit on the grid, inside the plate', () => {
  const plan = demoPlan();
  const grid = deriveGrid(plan);
  assert.ok(grid.xs.length > 1);
  for (const c of columns(plan, grid)) {
    assert.ok(c.box.x >= 0 && c.box.x + c.box.w <= plan.plate.w);
  }
});

test('a box overlaps itself and not its neighbour', () => {
  const a = { x: 0, y: 0, z: 0, w: 100, d: 100, h: 100 };
  assert.ok(overlaps(a, a));
  assert.ok(!overlaps(a, { ...a, x: 200 }));
});
```

## Files

**`server/lib/geom.js`**

```js
export const overlaps = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w &&
  a.y < b.y + b.d && b.y < a.y + a.d &&
  a.z < b.z + b.h && b.z < a.z + a.h;

export const inside = (box, plate) =>
  box.x >= 0 && box.y >= 0 && box.x + box.w <= plate.w && box.y + box.d <= plate.d;

export const centre = (b) => ({ x: b.x + b.w / 2, y: b.y + b.d / 2 });

/** Circulation first so services always have a spine, then the rest in program order. */
export function layout(plan) {
  const order = [...plan.rooms].sort((a, b) => (a.program === 'circulation' ? -1 : 0) - (b.program === 'circulation' ? -1 : 0));
  const circulation = order.filter((r) => r.program === 'circulation');
  const rest = order.filter((r) => r.program !== 'circulation');
  const corridor = Math.min(plan.plate.d, 2400);
  let y = 0;
  const out = [];
  for (const r of circulation) {
    out.push({ ...r, bbox: { x: 0, y, w: plan.plate.w, d: corridor } });
    y += corridor;
  }
  const band = plan.plate.d - y;
  const perRow = Math.ceil(Math.sqrt(rest.length));
  const rowH = Math.ceil(band / Math.max(1, Math.ceil(rest.length / perRow)));
  let col = 0; let row = 0;
  for (const r of rest) {
    const w = Math.floor(plan.plate.w / perRow);
    out.push({ ...r, bbox: { x: col * w, y: y + row * rowH, w: col === perRow - 1 ? plan.plate.w - col * w : w, d: rowH } });
    if (++col === perRow) { col = 0; row++; }
  }
  return out;
}

export const GRID = 6000;

export function deriveGrid(plan) {
  const xs = []; const ys = [];
  for (let x = 0; x <= plan.plate.w; x += GRID) xs.push(x);
  for (let y = 0; y <= plan.plate.d; y += GRID) ys.push(y);
  return { xs, ys };
}

export function columns(plan, grid, size = 300) {
  const out = [];
  grid.xs.forEach((x, i) => grid.ys.forEach((y, j) => {
    out.push({ id: `C-${i}-${j}`, family: 'structural', type: 'column',
      box: { x: x - size / 2, y: y - size / 2, z: 0, w: size, d: size, h: 3600 } });
  }));
  return out.filter((c) => inside(c.box, plan.plate));
}
```

## Gate

`npm test`. Then render `layout(demoPlan())` to SVG by hand once and eyeball the tiling.

## Done when

Room area sums to plate area exactly and columns never leave the plate.
