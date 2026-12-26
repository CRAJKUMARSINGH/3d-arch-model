import test from 'node:test';
import assert from 'node:assert/strict';
import { createRunHub } from '../server/lib/runstream.js';

function fakeRes() {
  const chunks = [];
  const handlers = {};
  return {
    chunks,
    ended: false,
    writeHead() {},
    write(chunk) { chunks.push(String(chunk)); return true; },
    on(event, fn) { (handlers[event] ||= []).push(fn); },
    emit(event) { for (const fn of handlers[event] || []) fn(); },
    end() { this.ended = true; this.emit('close'); }
  };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

const frames = (res) => res.chunks.filter((c) => !c.startsWith(':'));

test('a fresh run streams once and a reconnect replays only the tail', async () => {
  const hub = createRunHub();
  let runs = 0;
  const run = (emit) => {
    runs += 1;
    emit('planner:start', { rooms: 3 });
    emit('agent:elements', { key: 'archA', count: 4, batch: [] });
    emit('done', { id: 'demo-001' });
  };

  const first = fakeRes();
  hub.stream('s1:demo', first, { lastId: 0, run });
  await tick();

  assert.equal(runs, 1, 'the first click runs the pipeline once');
  assert.deepEqual(frames(first).map((f) => f.split('\n')[0]), ['id: 1', 'id: 2', 'id: 3']);

  // A reconnect says it already saw frame 1; only 2 and 3 may arrive, and the
  // pipeline must not run a second time.
  const second = fakeRes();
  hub.stream('s1:demo', second, { lastId: 1, run });
  await tick();

  assert.equal(runs, 1, 'a reconnect must not re-run the pipeline');
  const replayed = frames(second);
  assert.equal(replayed.length, 2, 'exactly the unseen frames replay');
  assert.ok(replayed[0].startsWith('id: 2\nevent: agent:elements\n'), 'replay resumes at the next frame id');
  assert.ok(replayed[1].startsWith('id: 3\nevent: done\n'));
});

test('a fresh click starts a new run even while an old one is addressable', async () => {
  const hub = createRunHub();
  let runs = 0;
  const run = (emit) => { runs += 1; emit('done', { id: `r${runs}` }); };

  hub.stream('s1:demo', fakeRes(), { lastId: 0, run });
  await tick();
  hub.stream('s1:demo', fakeRes(), { lastId: 0, run });
  await tick();

  assert.equal(runs, 2, 'a run with no Last-Event-ID is a new run, not a resume');
});

test('runs are isolated per key', async () => {
  const hub = createRunHub();
  const seen = [];
  const run = (emit) => emit('done', { id: 'x' });

  const a = fakeRes();
  hub.stream('s1:demo', a, { lastId: 0, run });
  await tick();
  const b = fakeRes();
  hub.stream('s2:clinic', b, { lastId: 0, run });
  await tick();

  assert.equal(frames(a).length, 1);
  assert.equal(frames(b).length, 1);
  assert.equal(seen.length, 0);
});

test('a failing pipeline still closes the stream on an error frame', async () => {
  const hub = createRunHub();
  const res = fakeRes();
  hub.stream('s1:demo', res, {
    lastId: 0,
    run: () => { throw new Error('plate unreachable'); }
  });
  await tick();

  const out = frames(res);
  assert.equal(out.length, 1);
  assert.ok(out[0].startsWith('id: 1\nevent: error\n'));
  assert.match(out[0], /plate unreachable/);
  assert.equal(res.ended, true, 'the stream closes even when the run throws');
});
