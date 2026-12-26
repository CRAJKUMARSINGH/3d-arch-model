---
week: 12
branch: w12-guard
gate: npm test
depends: 11
closes: [B-20]
---

## Objective

The compute routes cost CPU, so they sit behind a signed cookie and a per-session
budget. Over budget is a `429` with `retryAfter`, not a hang.

## Test first — `test/auth.test.js`

```js
test('a forged cookie is refused', () => {
  const good = sign('abc');
  assert.ok(verify(good));
  assert.ok(!verify(good.slice(0, -1) + (good.endsWith('0') ? '1' : '0')));
});

test('the budget is per session and per rolling minute', () => {
  const s = session('s1');
  for (let i = 0; i < BUDGET; i++) assert.ok(spend(s));
  const refused = spend(s);
  assert.equal(refused, false);
  assert.ok(s.retryAfter > 0);
  assert.ok(spend(session('s2')), 'another session has its own budget');
});

test('the compute routes carry the guard', () => {
  const server = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  for (const r of ['/run', '/boq.csv', '/sheets.pdf']) {
    assert.match(server, new RegExp(`app\\.(post|get)\\('${r}',\\s*requireSession,`));
  }
});
```

## Files

**`server/lib/auth.js`**

```js
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const SECRET = process.env.SESSION_SECRET || randomUUID();
export const BUDGET = 20;
const WINDOW = 60_000;

const mac = (id) => createHmac('sha256', SECRET).update(id).digest('base64url');
export const sign = (id) => `${id}.${mac(id)}`;

export function verify(token) {
  const [id, sig] = String(token ?? '').split('.');
  if (!id || !sig) return null;
  const want = Buffer.from(mac(id));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}

const sessions = new Map();
export function session(id) {
  if (!sessions.has(id)) sessions.set(id, { id, spent: 0, since: Date.now() });
  return sessions.get(id);
}
export const spend = (s) => {
  if (Date.now() - s.since > WINDOW) { s.spent = 0; s.since = Date.now(); }
  if (s.spent >= BUDGET) { s.retryAfter = Math.ceil((s.since + WINDOW - Date.now()) / 1000); return false; }
  s.spent++;
  return true;
};

/** Issues the cookie if absent, then holds the session to its budget. */
export function requireSession(req, res, next) {
  const id = verify(req.cookies?.sid) ?? randomUUID();
  res.cookie('sid', sign(id), { httpOnly: true, sameSite: 'lax' });
  const s = session(id);
  if (!spend(s)) return res.status(429).json({ error: 'run budget spent', retryAfter: s.retryAfter });
  next();
}
```

**`server/index.js`** — `cookie-parser`, then `requireSession` on `/run`, `/boq.csv`, `/boq.xlsx`, `/sheets.pdf`, `/sheets.dxf`, `/clashes.bcf`.

## Gate

`npm test`. Then 21 runs in a minute — the twenty-first is a `429` with `retryAfter`.

## Done when

Every compute route is gated and the client honours `retryAfter` instead of retrying blind.
