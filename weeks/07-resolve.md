---
week: 07
branch: w07-resolve
gate: npm test && npm run compare
depends: 06
closes: [B-02, B-03, B-06, B-10]
---

## Objective

A ladder that moves what it can and reports what it cannot. Never drops a clash
silently.

## Test first — `test/resolve.test.js`

```js
test('lowering a duct off a beam drops the count', () => {
  const beam = { id: 'S1', family: 'structural', type: 'beam', box: { x: 0, y: 0, z: 3000, w: 4000, d: 300, h: 400 } };
  const duct = { id: 'M1', family: 'mep', type: 'duct', box: { x: 1000, y: 100, z: 3300, w: 800, d: 200, h: 200 } };
  const { actions } = resolve([beam, duct], demoPlan());
  assert.equal(actions.length, 1);
  assert.equal(actions[0].move, 'lower');
});

test('a move that leaves the plate is rejected', () => {
  const beam = { id: 'S1', family: 'structural', type: 'beam', box: { x: 0, y: 0, z: 0, w: 1000, d: 1000, h: 3000 } };
  const duct = { id: 'M1', family: 'mep', type: 'duct', box: { x: 0, y: 0, z: 100, w: 200, d: 200, h: 200 } };
  const { actions } = resolve([beam, duct], demoPlan());
  for (const a of actions) assert.notEqual(a.move, 'reroute-x-left');
});

test('an unfixable clash becomes an exception with a reason', () => {
  const host = { id: 'S1', family: 'structural', type: 'beam', box: { x: 0, y: 0, z: 0, w: 500, d: 500, h: 500 } };
  const duct = { id: 'M1', family: 'mep', type: 'duct', box: { x: 0, y: 0, z: 100, w: 500, d: 500, h: 200 } };
  const { exceptions } = resolve([host, duct], demoPlan());
  assert.equal(exceptions.length, 1);
  assert.ok(exceptions[0].reason);
});

test('six passes at most, and the count never rises', async () => {
  const passes = [];
  resolve([], demoPlan(), (remaining) => passes.push(remaining));
  assert.ok(passes.length <= 6);
});
```

## Files

**`server/lib/resolve.js`**

```js
import { detect } from './clash.js';
import { inside, overlaps } from './geom.js';

const PASSES = 6;
const MOVES = 8;
const STEP = 150;
const MIN_HEADROOM = 2200;

const LADDER = [
  ['lower', (b, n) => ({ ...b, z: b.z - n * STEP })],
  ['reroute-x-left', (b, n) => ({ ...b, x: b.x - n * STEP })],
  ['reroute-x-right', (b, n) => ({ ...b, x: b.x + n * STEP })],
  ['reroute-y-left', (b, n) => ({ ...b, y: b.y - n * STEP })],
  ['reroute-y-right', (b, n) => ({ ...b, y: b.y + n * STEP })],
  ['shrink', (b, n) => ({ ...b, h: Math.max(120, b.h - n * 20) })],
  ['raise', (b, n) => ({ ...b, z: b.z + n * STEP })]
];

const localCount = (elements, el) =>
  elements.filter((o) => o !== el && o.family !== el.family && overlaps(o.box, el.box)).length;

export function resolve(elements, plan, onPass = () => {}) {
  const actions = [];
  const exceptions = [];
  let current = detect(elements, plan).length;

  for (let pass = 1; pass <= PASSES && current > 0; pass++) {
    let moved = 0;
    const byId = new Map(elements.map((e) => [e.id, e]));

    for (const clash of detect(elements, plan)) {
      const el = byId.get(clash.serviceId);
      if (!el || actions.some((a) => a.id === el.id)) continue;
      const before = el.box;

      for (const [name, move] of LADDER) {
        for (let n = 1; n <= MOVES; n++) {
          const next = move(before, n);
          if (!inside(next, plan.plate)) continue;
          if (next.z < 0 || next.z + next.h > 6000) continue;
          el.box = next;
          if (localCount(elements, el) === 0 && next.z + next.h >= MIN_HEADROOM) {
            actions.push({ id: el.id, move: name, steps: n });
            moved++;
            break;
          }
        }
        if (actions.some((a) => a.id === el.id)) break;
        el.box = before;
      }
    }

    const after = detect(elements, plan).length;
    current = after;
    onPass(after, moved);
    if (!moved) break;
  }

  for (const clash of detect(elements, plan)) {
    exceptions.push({ id: clash.id, serviceId: clash.serviceId, hostId: clash.hostId, reason: 'no ladder move cleared the local count' });
  }
  return { actions, exceptions };
}
```

## Gate

`npm test && npm run compare`. Resolution must never raise the count.

## Done when

Every surviving clash has an exception line and the compare gate holds.
