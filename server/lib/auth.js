// A signed session cookie and a per-session rate limit on the compute routes.
// The signature makes the session id unforgeable; the limiter keeps one caller
// from running the pipeline without bound (B-20).
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SECRET = process.env.SESSION_SECRET || randomBytes(24).toString('hex');

export const SESSION_COOKIE = 'aecforge_session';
export const RATE_MAX = 12;
export const RATE_WINDOW_MS = 60_000;

const sign = (value) => createHmac('sha256', SECRET).update(value).digest('base64url');

export function issueSession(id = randomBytes(9).toString('hex')) {
  return { id, cookie: `${SESSION_COOKIE}=${id}.${sign(id)}` };
}

export function verifySession(header) {
  if (!header || typeof header !== 'string') return null;

  const pair = header.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${SESSION_COOKIE}=`));
  if (!pair) return null;

  const value = pair.slice(SESSION_COOKIE.length + 1);
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return null;

  const id = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(sign(id));
  if (given.length !== expected.length) return null;

  return timingSafeEqual(given, expected) ? id : null;
}

const hits = new Map();

export function rateLimit(id, { now = Date.now(), max = RATE_MAX, windowMs = RATE_WINDOW_MS } = {}) {
  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(id, recent);
    return { allowed: false, remaining: 0, retryAfter: windowMs - (now - recent[0]) };
  }
  recent.push(now);
  hits.set(id, recent);
  return { allowed: true, remaining: max - recent.length };
}

export function resetRateLimit() { hits.clear(); }

export function requireSession(req, res, next) {
  let id = verifySession(req.headers.cookie);
  if (!id) {
    const session = issueSession();
    id = session.id;
    res.setHeader('set-cookie', `${session.cookie}; HttpOnly; Path=/; SameSite=Lax`);
  }
  req.sessionId = id;

  const limit = rateLimit(id);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many runs from this session; please wait.', retryAfter: limit.retryAfter });
  }
  return next();
}
