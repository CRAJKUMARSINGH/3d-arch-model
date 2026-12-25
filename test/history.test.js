import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.COMPARE_HISTORY = join(mkdtempSync(join(tmpdir(), 'hist-')), 'h.json');
const { append, read, prune } = await import('../scripts/history.js');

const row = (id, exceptions) => ({ id, exceptions, open: 0, total: 1 });

test('appended runs group by plate', () => {
  append([row('demo', 1), row('mall', 5)]);
  append([row('demo', 2)]);
  const h = read();
  assert.deepEqual(h.demo.map((r) => r.exceptions), [1, 2]);
  assert.equal(h.mall.length, 1);
});

test('read caps the series', () => {
  for (let i = 0; i < 10; i++) append([row('clinic', i)]);
  assert.equal(read(3).clinic.length, 3);
  assert.equal(read(3).clinic.at(-1).exceptions, 9);
});

test('prune keeps the newest across plates', () => {
  prune(2);
  const h = read(100);
  for (const id of Object.keys(h)) assert.ok(h[id].length <= 2);
});

test('an absent file reads empty', () => {
  process.env.COMPARE_HISTORY = join(mkdtempSync(join(tmpdir(), 'hist2-')), 'none.json');
  assert.deepEqual(read(), {});
});
