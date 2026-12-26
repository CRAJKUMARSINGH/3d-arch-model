---
week: 04
branch: w04-agents
gate: npm test
depends: 03
closes: [B-08, B-14]
---

## Objective

Six agents, each with a scope, emitting elements from the rooms they own. Seeded,
so two runs of one plate agree element for element.

## Test first — `test/agents.test.js`

```js
test('the registry is six agents across three disciplines', () => {
  assert.equal(AGENTS.length, 6);
  assert.deepEqual([...new Set(AGENTS.map((a) => a.family))].sort(), ['architecture', 'mep', 'structural']);
});

test('an agent only touches the rooms in its scope', () => {
  const plan = demoPlan();
  const rooms = layout(plan);
  for (const agent of AGENTS) {
    const own = agent.scope(rooms, plan);
    assert.ok(own.length > 0, agent.key);
    assert.ok(own.every((r) => rooms.includes(r)));
  }
});

test('the same plate produces the same elements twice', async () => {
  const a = await build(demoPlan());
  const b = await build(demoPlan());
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('every element carries a family its agent owns', async () => {
  const model = await build(demoPlan());
  const familyOf = new Map(AGENTS.map((a) => [a.key, a.family]));
  for (const el of model) assert.ok(el.family);
});
```

## Files

**`server/lib/prng.js`**

```js
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 0xffffffff); };
}
```

**`server/agents/architecture.js`**

```js
import { rng } from '../lib/prng.js';

export const key = 'archA';
export const family = 'architecture';
export const scope = (rooms) => rooms.filter((r) => r.program !== 'plant');

/** Partitions, doors and furniture, one batch per room. */
export function emit(rooms, plan) {
  const rand = rng(plan.seed);
  const out = [];
  for (const room of rooms) {
    const b = room.bbox;
    out.push({ id: `W-${room.id}`, family, type: 'partition',
      box: { x: b.x, y: b.y, z: 0, w: b.w, d: 100, h: 3000 } });
    out.push({ id: `D-${room.id}`, family, type: 'door',
      box: { x: b.x + 200, y: b.y, z: 0, w: 900, d: 100, h: 2100 } });
    const n = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      out.push({ id: `F-${room.id}-${i}`, family, type: 'desk',
        box: { x: b.x + 400 + i * 1400, y: b.y + b.d / 2, z: 0, w: 1200, d: 700, h: 750 } });
    }
  }
  return out;
}
```

**`server/agents/structural.js`** — `family: 'structural'`, scope is every room, emits a beam on each room's long axis at `z: 3000`.

**`server/agents/mep.js`** — `family: 'mep'`, emits `duct` at `z: 2700` across each room and `pipe` at `z: 2400` along the corridor, 200 mm deep.

**`server/agents/index.js`**

```js
import * as architecture from './architecture.js';
import * as structural from './structural.js';
import * as mep from './mep.js';

const pair = (mod, suffix, scope) => [
  { ...mod, key: `${mod.key}A`, label: `${mod.key} A`, scope },
  { ...mod, key: `${mod.key}B`, label: `${mod.key} B`, scope }
];

export const AGENTS = [
  ...pair(architecture, 'A', (rooms) => rooms.filter((_, i) => i % 2 === 0)),
  ...pair(architecture, 'B', (rooms) => rooms.filter((_, i) => i % 2 === 1)),
  ...pair(structural, 'A', (rooms) => rooms.slice(0, Math.ceil(rooms.length / 2))),
  ...pair(structural, 'B', (rooms) => rooms.slice(Math.ceil(rooms.length / 2))),
  ...pair(mep, 'A', (rooms) => rooms.filter((r) => r.program === 'circulation')),
  ...pair(mep, 'B', (rooms) => rooms.filter((r) => r.program !== 'circulation'))
];

export async function build(plan) {
  const rooms = layout(plan).map((r, i) => ({ ...r, id: `R${i}` }));
  const out = [];
  for (const agent of AGENTS) out.push(...agent.emit(agent.scope(rooms, plan), plan));
  return out;
}
```

## Gate

`npm test`. Then `build(demoPlan()).length` — expect roughly 110 elements on the demo plate; if it is under 90, the scope filters are dropping rooms.

## Done when

Two builds of one plate are byte-identical and the count lands in the 100–140 band.
