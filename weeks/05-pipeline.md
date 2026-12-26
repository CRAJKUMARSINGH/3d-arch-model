---
week: 05
branch: w05-pipeline
gate: npm test
depends: 04
closes: [B-04, B-05]
---

## Objective

Stages in a fixed order, streamed as server-sent events with ids, ending in one
`done` payload that carries everything the UI needs.

## Test first — `test/pipeline.test.js`

```js
test('the stage order is fixed', async () => {
  const seen = [];
  await runPipeline(demoPlan(), (t) => seen.push(t));
  const first = (name) => seen.indexOf(name);
  assert.ok(first('planner:start') < first('agent:start'));
  assert.ok(first('agent:start') < first('clash:found'));
  assert.ok(first('clash:found') < first('resolve:pass'));
  assert.equal(seen.at(-1), 'done');
});

test('the done payload carries every artefact', async () => {
  const done = await runPipeline(demoPlan(), () => {});
  for (const key of ['model', 'clashes', 'resolved', 'exceptions', 'drawings', 'boq', 'walkthrough', 'ms', 'seed']) {
    assert.ok(key in done, key);
  }
  assert.equal(done.seed, demoPlan().seed);
});
```

## Files

**`server/sse.js`**

```js
export function openStream(res) {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'keep-alive'
  });
}

/** Numbered frames; a reconnect resumes from Last-Event-ID. */
export const emitter = (res, { start = 0 } = {}) => {
  let id = start;
  return (type, data) => res.write(`id: ${++id}\nevent: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
};
```

**`server/pipeline.js`**

```js
import { build, AGENTS } from './agents/index.js';
import { layout, columns, deriveGrid } from './lib/geom.js';
import { detect } from './lib/clash.js';
import { resolve } from './lib/resolve.js';
import { drawings } from './lib/drawings.js';
import { takeoff } from './lib/boq.js';
import { buildPath } from './lib/walkthrough.js';

export async function runPipeline(plan, emit) {
  const t0 = Date.now();
  emit('planner:start', { seed: plan.seed });

  const elements = columns(plan, deriveGrid(plan));
  for (const agent of AGENTS) {
    emit('agent:start', { key: agent.key, label: agent.label });
    const batch = await agent.emit(agent.scope(layout(plan).map((r, i) => ({ ...r, id: `R${i}` })), plan), plan);
    elements.push(...batch);
    emit('agent:elements', { key: agent.key, count: batch.length, batch });
    emit('agent:done', { key: agent.key, label: agent.label, count: batch.length });
  }

  const clashes = detect(elements, plan);
  emit('clash:found', { count: clashes.length, clashes });

  let pass = 0;
  const { actions, exceptions } = resolve(elements, plan, (remaining, moved) => {
    emit('resolve:pass', { pass: ++pass, remaining, actions: moved });
  });
  const open = clashes.length - actions.length;
  emit('clash:resolved', { actions, remaining: open, exceptions });

  const done = {
    model: { elements, plan }, clashes: clashes.length, resolved: actions.length, open,
    exceptions, drawings: drawings(plan, elements, clashes), boq: takeoff(elements, plan),
    walkthrough: buildPath(plan), ms: Date.now() - t0, seed: plan.seed
  };
  emit('done', done);
  return done;
}
```

## Gate

`npm test`, then `curl -N -X POST localhost:3000/run -d '{"fixture":"demo"}' -H 'content-type: application/json'` — frames in order, last one `done`.

## Done when

A killed stream resumes from `Last-Event-ID` and the payload is complete.
