import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tmp = join(mkdtempSync(join(tmpdir(), 'cmp-')), 'baseline.json');
process.env.COMPARE_BASELINE = tmp;

const { check, saveBaseline, loadBaseline } = await import('../scripts/thresholds.js');

const row = (id, exceptions, open = 0, candidates = null) => ({ id, exceptions, open, candidates });

test('a breach above the limit is reported', () => {
  const r = check([row('mall', 95)], { mall: { exceptions: 90, open: 0 } });
  assert.equal(r.breaches.length, 1);
  assert.equal(r.breaches[0].over, 5);
});

test('at the limit passes, one over does not', () => {
  assert.equal(check([row('mall', 90)], { mall: { exceptions: 90, open: 0 } }).breaches.length, 0);
  assert.equal(check([row('mall', 91)], { mall: { exceptions: 90, open: 0 } }).breaches.length, 1);
});

test('tolerance raises every limit', () => {
  assert.equal(check([row('mall', 93)], { mall: { exceptions: 90, open: 0 } }, 3).breaches.length, 0);
});

test('open clashes are checked too', () => {
  const r = check([row('demo', 0, 2)], { demo: { exceptions: 0, open: 0 } });
  assert.equal(r.breaches[0].metric, 'open');
});

test('an unknown fixture in the baseline is skipped', () => {
  assert.equal(check([row('new', 999)], { mall: { exceptions: 1, open: 0 } }).breaches.length, 0);
});

test('a missing baseline reports unchecked', () => {
  assert.equal(check([row('mall', 999)], null).checked, false);
});

test('save then load round-trips', () => {
  saveBaseline([row('demo', 1, 0, 2400)]);
  assert.deepEqual(loadBaseline(), { demo: { exceptions: 1, open: 0, openRate: 0, candidates: 2400 } });
});

test('the candidate budget is gated like the open count', () => {
  const base = { mall: { exceptions: 0, open: 0, openRate: 0, candidates: 2400 } };
  assert.equal(check([row('mall', 0, 0, 2400)], base).breaches.length, 0);
  const over = check([row('mall', 0, 0, 2401)], base);
  assert.equal(over.breaches.some((b) => b.metric === 'candidates' && b.over === 1), true);
});

test('a baseline without a candidate budget skips the check', () => {
  const base = { mall: { exceptions: 0, open: 0, openRate: 0 } };
  assert.equal(check([row('mall', 0, 0, 99999)], base).breaches.length, 0);
});

test('an open rate above the limit is reported', () => {
  const r = check([{ id: 'mall', exceptions: 0, open: 10, clashes: 100 }], { mall: { exceptions: 0, open: 0, openRate: 5 } });
  assert.equal(r.breaches.some((b) => b.metric === 'openRate'), true);
});

test('an open rate at the limit passes', () => {
  const r = check([{ id: 'mall', exceptions: 0, open: 5, clashes: 100 }], { mall: { exceptions: 0, open: 10, openRate: 5 } });
  assert.equal(r.breaches.length, 0);
});

test('a missing rate falls back to the default of five percent', () => {
  const r = check([{ id: 'demo', exceptions: 0, open: 6, clashes: 100 }], { demo: { exceptions: 0, open: 10 } });
  assert.equal(r.breaches[0].metric, 'openRate');
  assert.equal(r.breaches[0].limit, 5);
});

test('a zero-clash run does not divide by zero', () => {
  const r = check([{ id: 'demo', exceptions: 0, open: 0, clashes: 0 }], { demo: { exceptions: 0, open: 0 } });
  assert.equal(r.breaches.length, 0);
});

test('the baseline records the rate', () => {
  saveBaseline([{ id: 'mall', exceptions: 1, open: 3, clashes: 200 }]);
  assert.equal(loadBaseline().mall.openRate, 1.5);
});

test('the baseline records the candidate budget', () => {
  saveBaseline([{ id: 'mall', exceptions: 1, open: 3, clashes: 200, candidates: 2377 }]);
  assert.equal(loadBaseline().mall.candidates, 2377);
});
