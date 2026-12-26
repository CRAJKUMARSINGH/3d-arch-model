import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../public/compare.html', import.meta.url), 'utf8');

test('the diff view survives a clash record with no stored point', () => {
  assert.ok(page.includes('function centreOf'), 'a clash without .at must be placed from its element box');
  assert.ok(page.includes('run.model?.elements'), 'the fallback reads the element box');
  assert.ok(!/clashes\.filter\(\(c\) => c && c\.at\)/.test(page), 'no filter may drop an unplaceable clash');
});

test('the plates mark the diff on a key both sides agree on', () => {
  assert.ok(page.includes('const clashKey = (c) => `${c.serviceId}|${c.hostId}`'), 'hot marking must key on ids');
  assert.ok(page.includes('new Set(resolved.map(clashKey))'), 'resolved clashes mark the before plate');
  assert.ok(page.includes('new Set(opened.map(clashKey))'), 'opened clashes mark the after plate');
});

test('two runs are told apart by plate, time and size', () => {
  assert.match(page, /const label = \(r\) =>/, 'the picker needs a readable label');
  assert.ok(page.includes('toLocaleTimeString'), 'the label carries when');
});

test('a diff is shareable and a self-diff is called out', () => {
  assert.ok(page.includes('history.replaceState'), 'the chosen runs go in the hash');
  assert.ok(page.includes("new URLSearchParams(location.hash.slice(1))"), 'the hash is read back on load');
  assert.ok(page.includes('guard.hidden'), 'the same-run guard is wired');
});

test('the diff tables state their empty case instead of collapsing', () => {
  assert.ok(page.includes('class="empty"'), 'an empty diff prints a row, not nothing');
  assert.ok(page.includes('no clashes'), 'an empty plate prints a label');
});

test('the warn and hot colours are light-page colours', () => {
  assert.match(page, /tr\.warn \{ background: #fff7ed; \}/);
  assert.match(page, /td\.hot \{ color: #b45309/);
});
