---
week: 11
branch: w11-runs
gate: npm test && npm run compare
depends: 10
closes: [B-19, B-21, B-22]
---

## Objective

Every run stored, replayable and diffable. Frames numbered and kept alive, so a
dropped connection resumes instead of restarting. The baseline only writable on
`main`.

## Test first — `test/runs.test.js`

```js
test('a stored run replays without recomputing', async () => {
  const done = await runPipeline(demoPlan(), () => {});
  const id = done.id;
  assert.ok(id);
  assert.equal(load(id).boq.total, done.boq.total);
  assert.ok(list().some((r) => r.id === id));
});

test('two runs diff into added, removed, moved, opened, resolved', async () => {
  const a = await runPipeline(demoPlan(), () => {});
  const b = await runPipeline(demoPlan(), () => {});
  const d = diff(load(a.id), load(b.id));
  for (const k of ['added', 'removed', 'moved', 'opened', 'resolved']) assert.ok(Array.isArray(d[k]), k);
});

test('the baseline refuses a write off main', () => {
  assert.throws(() => assertBaselineWritable('w11-runs'), /main/);
});
```

## Files

**`server/lib/runs.js`** — `save(done)` slugs an id from the plate, drops `model.elements` and the sheet SVGs, writes `runs/<id>.json`; `load`, `list`, and `diff(before, after)` keyed on element id with a 1 mm move tolerance.

**`server/lib/revisions.js`** — `nextRevision('Z') === 'AA'`, `keep(superseded, next)`.

**`server/sse.js`** — add a 15 s `: keep-alive` frame and a monotonic `id` on every frame; `runPipeline` stamps `done.id`.

**`scripts/thresholds.js`** — `assertBaselineWritable(branch)` throws unless the branch is `main`.

**`public/compare.html`** — two run pickers, the diff table, before/after clash plate.

## Gate

`npm test && npm run compare`, then two runs and `GET /runs/diff?a=…&b=…`.

## Done when

A replay equals the run it replays, and killing the stream mid-run resumes from the last id.
