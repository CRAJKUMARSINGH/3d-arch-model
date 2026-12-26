import test from 'node:test';
import assert from 'node:assert/strict';
import {
  issueSession, verifySession, rateLimit, resetRateLimit, requireSession,
  SESSION_COOKIE, RATE_MAX, RATE_WINDOW_MS
} from '../server/lib/auth.js';

test('a signed session cookie verifies back to its id', () => {
  const { id, cookie } = issueSession('abcd1234');
  assert.equal(id, 'abcd1234');
  assert.ok(cookie.startsWith(`${SESSION_COOKIE}=`));
  assert.equal(verifySession(cookie), 'abcd1234', 'a full Cookie header must verify');
});

test('a tampered or forged cookie is rejected', () => {
  const value = issueSession('abcd1234').cookie.split('=')[1];
  const flipped = value.replace(/^[0-9a-f]/, (c) => (c === '0' ? '1' : '0'));
  assert.equal(verifySession(`${SESSION_COOKIE}=${flipped}`), null, 'a changed id must break the signature');
  assert.equal(verifySession(`${SESSION_COOKIE}=abcd1234.Ym9ndXM`), null, 'a made-up signature must fail');
});

test('a missing or malformed cookie is rejected', () => {
  for (const header of [undefined, '', 'other=1', `${SESSION_COOKIE}=nosignature`, `${SESSION_COOKIE}=a.b.c`]) {
    assert.equal(verifySession(header), null);
  }
});

test('a session is allowed a fixed number of runs per window, then blocked', () => {
  resetRateLimit();
  const t0 = 1_000_000;
  for (let i = 0; i < RATE_MAX; i++) {
    assert.equal(rateLimit('sess-a', { now: t0 + i }).allowed, true, `run ${i} should be allowed`);
  }
  const blocked = rateLimit('sess-a', { now: t0 + RATE_MAX });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfter > 0 && blocked.retryAfter <= RATE_WINDOW_MS);
});

test('the window rolls over', () => {
  resetRateLimit();
  const t0 = 5_000_000;
  for (let i = 0; i < RATE_MAX; i++) rateLimit('sess-b', { now: t0 });
  assert.equal(rateLimit('sess-b', { now: t0 }).allowed, false);
  assert.equal(rateLimit('sess-b', { now: t0 + RATE_WINDOW_MS + 1 }).allowed, true);
});

test('sessions do not share a budget', () => {
  resetRateLimit();
  for (let i = 0; i < RATE_MAX; i++) rateLimit('sess-c', { now: 0 });
  assert.equal(rateLimit('sess-c', { now: 0 }).allowed, false);
  assert.equal(rateLimit('sess-d', { now: 0 }).allowed, true);
});

test('the guard hands a fresh caller a signed cookie and lets it through', () => {
  resetRateLimit();
  const req = { headers: {} };
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status() { return this; }, json() {} };
  let called = false;
  requireSession(req, res, () => { called = true; });

  assert.equal(called, true, 'the first call must reach the handler');
  assert.ok(req.sessionId, 'the request must carry a session id downstream');
  assert.match(res.headers['set-cookie'], /HttpOnly/, 'the issued cookie must be HttpOnly');
  assert.equal(verifySession(res.headers['set-cookie'].split(';')[0]), req.sessionId);
});

test('a session over its budget is refused with 429', () => {
  resetRateLimit();
  const { cookie } = issueSession('sess-x');
  const req = { headers: { cookie } };
  let status = 0; let body = null;
  const res = { setHeader() {}, status(c) { status = c; return this; }, json(b) { body = b; } };

  for (let i = 0; i < RATE_MAX; i++) requireSession(req, res, () => {});
  requireSession(req, res, () => {});
  assert.equal(status, 429);
  assert.match(body.error, /too many/i);
});
