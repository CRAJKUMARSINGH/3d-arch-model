---
week: 06
branch: w06-clash
gate: npm test && npm run compare
depends: 05
closes: [B-01]
---

## Objective

Clashes found through a per-family grid, so a service only queries hosts it can
actually hit. Severity from penetration depth.

## Test first — `test/clash.test.js`

```js
test('a duct through a beam is a clash', () => {
  const beam = { id: 'S1', family: 'structural', type: 'beam', box: { x: 0, y: 0, z: 3000, w: 4000, d: 300, h: 400 } };
  const duct = { id: 'M1', family: 'mep', type: 'duct', box: { x: 1000, y: 100, z: 2700, w: 800, d: 200, h: 200 } };
  assert.equal(detect([beam, duct], demoPlan()).length, 1);
});

test('two elements of one family do not clash', () => {
  const a = { id: 'M1', family: 'mep', type: 'duct', box: { x: 0, y: 0, z: 2700, w: 100, d: 100, h: 100 } };
  assert.equal(detect([a, { ...a, id: 'M2' }], demoPlan()).length, 0);
});

test('severity rises with penetration', () => {
  const host = { id: 'S1', family: 'structural', type: 'beam', box: { x: 0, y: 0, z: 3000, w: 4000, d: 300, h: 400 } };
  const graze = { id: 'M1', family: 'mep', type: 'duct', box: { x: 0, y: 0, z: 3300, w: 800, d: 200, h: 200 } };
  const deep = { id: 'M2', family: 'mep', type: 'duct', box: { x: 0, y: 0, z: 3100, w: 800, d: 200, h: 200 } };
  const sev = (duct) => detect([host, duct], demoPlan())[0].severity;
  assert.ok(sev(deep) === 'hard' && sev(graze) === 'soft');
});
```

## Files

**`server/lib/clash.js`**

```js
import { overlaps } from './geom.js';

const CELL = 2000;
const HOSTS = new Set(['structural', 'architecture']);

const grid = () => new Map();
const cellKey = (x, y) => `${Math.floor(x / CELL)}:${Math.floor(y / CELL)}`;

function insert(index, el) {
  const b = el.box;
  for (let x = b.x; x <= b.x + b.w; x += CELL) {
    for (let y = b.y; y <= b.y + b.d; y += CELL) {
      const k = cellKey(x, y);
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(el);
    }
  }
}

const penetration = (a, b) => Math.min(
  Math.min(a.z + a.h, b.z + b.h) - Math.max(a.z, b.z),
  Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y),
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
);

export function detect(elements, plan) {
  const index = grid();
  for (const el of elements) if (HOSTS.has(el.family)) insert(index, el);

  const out = [];
  const seen = new Set();
  for (const service of elements) {
    if (HOSTS.has(service.family)) continue;
    const b = service.box;
    for (let x = b.x; x <= b.x + b.w; x += CELL) {
      for (let y = b.y; y <= b.y + b.d; y += CELL) {
        for (const host of index.get(cellKey(x, y)) ?? []) {
          const key = `${service.id}|${host.id}`;
          if (seen.has(key) || !overlaps(service.box, host.box)) continue;
          seen.add(key);
          const depth = penetration(service.box, host.box);
          out.push({ id: `X-${out.length + 1}`, serviceId: service.id, hostId: host.id,
            serviceType: service.type, hostType: host.type, depth, severity: depth > 120 ? 'hard' : 'soft' });
        }
      }
    }
  }
  return out;
}
```

## Gate

`npm test`, then `npm run compare` — the demo plate must land inside its clash budget in `compare.baseline.json`.

## Done when

Detection is stable across runs and the candidate count stays under the budget.
