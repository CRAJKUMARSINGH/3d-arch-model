import test from 'node:test';
import assert from 'node:assert/strict';
import { openStream, emitter, HEARTBEAT_MS } from '../server/sse.js';

function fakeRes() {
  const chunks = [];
  const handlers = {};
  return {
    status: 0,
    headers: null,
    chunks,
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    write(chunk) { chunks.push(String(chunk)); return true; },
    on(event, fn) { (handlers[event] ||= []).push(fn); },
    emit(event) { for (const fn of handlers[event] || []) fn(); },
    end() { this.ended = true; }
  };
}

test('the stream announces itself as an event stream', () => {
  const res = fakeRes();
  openStream(res);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'text/event-stream');
  assert.equal(res.headers['cache-control'], 'no-cache');
  res.emit('close');
});

test('the heartbeat is a 15 second comment frame', async () => {
  assert.equal(HEARTBEAT_MS, 15000);

  const res = fakeRes();
  const h = openStream(res, { heartbeat: 5 });
  await new Promise((r) => setTimeout(r, 30));
  h.stop();

  const pings = res.chunks.filter((c) => c.startsWith(':'));
  assert.ok(pings.length >= 2, `expected keep-alive comments, got ${res.chunks.length} frames`);
  assert.ok(pings.every((p) => p.includes('keep-alive')));
});

test('the heartbeat stops when the client goes away', async () => {
  const res = fakeRes();
  openStream(res, { heartbeat: 5 });
  res.emit('close');
  const before = res.chunks.length;
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(res.chunks.length, before, 'a closed stream must not keep ticking');
});

test('every frame carries a monotonic id so a reconnect can resume', () => {
  const res = fakeRes();
  const emit = emitter(res);
  emit('planner:start', { rooms: 3 });
  emit('done', { elements: 1 });
  assert.equal(res.chunks[0], 'id: 1\nevent: planner:start\ndata: {"rooms":3}\n\n');
  assert.ok(res.chunks[1].startsWith('id: 2\nevent: done\n'));
});

test('a reconnect resumes the id from the last event it saw', () => {
  const res = fakeRes();
  const emit = emitter(res, { start: 41 });
  emit('agent:start', { key: 'archA' });
  assert.ok(res.chunks[0].startsWith('id: 42\nevent: agent:start\n'));
});
