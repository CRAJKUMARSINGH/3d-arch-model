import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../public/examples/index.html', import.meta.url), 'utf8');

test('every workflow row carries a movement table', () => {
  for (const wf of ['1-massing', '3-interiors', '2-documentation', '4-walkthrough', '5-boq']) {
    assert.ok(page.includes(`data-wf="${wf}"`), `row ${wf} has no hook`);
  }
});

test('each workflow reads its own plate, so the tables differ', () => {
  const plates = /const PLATES = (\{[^}]+\})/.exec(page)?.[1];
  assert.ok(plates, 'the plate map is missing');
  const used = [...plates.matchAll(/'([a-z]+)'/g)].map((m) => m[1]).filter((v) => !v.includes('-'));
  assert.ok(new Set(used).size >= 3, 'the five tables must not all read one plate');
});

test('a plate with no second run says so instead of rendering empty', () => {
  assert.match(page, /run it twice to record a movement/);
  assert.match(page, /if \(ids\.length < 2\)/);
});

test('the index still links each example and the full diff', () => {
  assert.ok(page.includes('/compare-page#a='));
  for (const n of ['1-massing.html', '2-documentation.html', '3-interiors.html', '4-walkthrough.html', '5-boq.html']) {
    assert.ok(page.includes(n), `missing ${n}`);
  }
});
