---
week: 02
branch: w02-intake
gate: npm test
depends: 01
closes: [B-11, B-12]
---

## Objective

One contract for a plan, from JSON or from a DXF `ENTITIES` block. Bad input is
refused with a reason, never coerced.

## Test first — `test/plan.test.js`

```js
test('a plan without a plate is refused', () => {
  assert.throws(() => parsePlan(JSON.stringify({ rooms: [] })), /plate/);
});

test('a plan is normalised and seeded from the plate', () => {
  const plan = parsePlan(JSON.stringify({ plate: { w: 40000, d: 19000 }, program: [{ name: 'office', count: 2 }] }));
  assert.equal(plan.plate.w, 40000);
  assert.ok(plan.seed > 0);
  assert.equal(plan.rooms.length, 2);
});

test('a DXF with no closed polyline is refused', () => {
  assert.throws(() => parsePlan('0\nSECTION\n', 'x.dxf'), /closed polyline/);
});
```

## Files

**`server/lib/plan.js`**

```js
const SEED_MIN = 1;

export const hash = (s) => {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h) || SEED_MIN;
};

export function demoPlan() {
  return normalise({ plate: { w: 24000, d: 12000 }, program: [{ name: 'office', count: 2 }, { name: 'circulation', count: 1 }] });
}

export function normalise(raw) {
  if (!raw?.plate?.w || !raw?.plate?.d) throw new Error('plan needs a plate with w and d');
  const plate = { w: Math.round(raw.plate.w), d: Math.round(raw.plate.d) };
  const program = (raw.program ?? []).map((p) => ({ name: String(p.name), count: Math.max(1, p.count | 0) }));
  const rooms = [];
  for (const p of program) for (let i = 0; i < p.count; i++) rooms.push({ program: p.name });
  const plan = { plate, program, rooms, lang: raw.lang ?? 'en' };
  plan.seed = hash(JSON.stringify(plate) + program.map((p) => p.name).join());
  return plan;
}

export function parsePlan(text, filename = '') {
  if (/\.dxf$/i.test(filename) || /^0\s*\nSECTION/m.test(text)) return normalise(fromDxf(text));
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('plan is not JSON and not a DXF'); }
  return normalise(raw);
}

/** ENTITIES LWPOLYLINE with 4 vertices and closed flag. */
function fromDxf(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const pts = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] !== '10') continue;
    const x = Number(lines[i + 1]);
    const y = Number(lines[lines.indexOf('20', i) + 1]);
    if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
  }
  if (pts.length < 4) throw new Error('no closed polyline in the DXF');
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs);
  const d = Math.max(...ys) - Math.min(...ys);
  if (!w || !d) throw new Error('closed polyline has no area');
  return { plate: { w, d }, program: [{ name: 'office', count: Math.max(1, Math.round(w * d / 12e6)) }] };
}
```

## Gate

`npm test`. Then `POST /plan/parse` with a good plan and a bad one; 200 and 400.

## Done when

Both formats land on the same object shape and the seed is stable across runs.
