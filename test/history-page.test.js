import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../public/history.html', import.meta.url), 'utf8');

test('the trend page carries the same diff tables as the comparison page', () => {
  for (const col of ['<th>element</th>', '<th>clash</th>', '<th>change</th>']) {
    assert.ok(page.includes(col), `history is missing ${col}`);
  }
  assert.ok(page.includes('/runs/diff?a='), 'history reads the same diff endpoint');
});

test('movement is stated against the previous run, not against nothing', () => {
  assert.ok(page.includes('series.at(-2)'), 'the comparison point is the previous recorded run');
  assert.ok(page.includes('data-plate='), 'each plate section is addressable');
});

test('a plate with fewer than two stored runs still shows movement', () => {
  assert.match(page, /if \(ids\.length < 2\) return;/, 'the deep tables are optional, the delta table is not');
  assert.ok(page.includes('what moved since the previous recorded run'));
});

test('the store is read newest-first and capped', () => {
  assert.ok(page.includes('runs.slice(-cap).reverse()'), 'the newest runs are the ones read');
  assert.match(page, /runIndex\(cap = 24\)/);
});

test('the full diff links into the comparison page with its own hash', () => {
  assert.ok(page.includes('/compare-page#a='), 'the link carries both ids');
});
