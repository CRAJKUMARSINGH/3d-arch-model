---
week: 10
branch: w10-walk
gate: npm test
depends: 09
closes: [B-13]
---

## Objective

A camera path down the circulation, a viewer that draws the model, and captions
keyed to the walk's own waypoints.

## Test first — `test/walkthrough.test.js`

```js
test('the path follows the circulation and stays inside the plate', () => {
  const plan = demoPlan();
  const walk = buildPath(plan);
  assert.ok(walk.points.length > 2);
  for (const p of walk.points) assert.ok(p.x >= 0 && p.x <= plan.plate.w);
});

test('dwells are monotonic and inside the duration', () => {
  const walk = buildPath(demoPlan());
  for (let i = 1; i < walk.dwells.length; i++) assert.ok(walk.dwells[i].at >= walk.dwells[i - 1].at);
  assert.ok(walk.dwells.at(-1).at <= walk.durationS);
});

test('every dwell records the program underfoot', () => {
  const plan = demoPlan();
  const walk = buildPath(plan);
  for (const d of walk.dwells) assert.ok(d.program);
});
```

## Files

**`server/lib/walkthrough.js`** — corridor spine, `programAt(plan, point)`, eye height 1650 (1780 in an atrium), `dwells` carrying `{ at, program }`, `durationS` from path length at 1.4 m/s.

**`public/viewer.js`** — three.js scene, `addElements(batch)`, `setLayers(map)`, `setClashes(bool)`, `playPath(seconds)`, arrow keys, reduced-motion short circuit.

**`public/audio-player.js`** — `mountCaptions(el, cues)` only, for now.

## Gate

`npm test`, then `npm start` and press **Walkthrough**.

## Done when

The camera flies the corridor, the captions change at the dwells, and reduced motion skips the flight.
