import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertBaselineWritable } from '../scripts/thresholds.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('the baseline is only accepted on main', () => {
  assert.throws(() => assertBaselineWritable('feature/clash-fix', ''), /main/,
    'a feature branch must not move the shared baseline');
  assert.equal(assertBaselineWritable('main', ''), true);
  assert.equal(assertBaselineWritable('nogit', ''), true, 'a repo without git is not blocked');
  assert.equal(assertBaselineWritable('feature/clash-fix', '1'), true, 'an explicit override wins');
});

test('every path that can write the baseline asks the guard first', () => {
  assert.match(read('scripts/compare.js'), /assertBaselineWritable/, 'the CLI update path must call the guard');
  assert.match(read('server/index.js'), /assertBaselineWritable/, 'the baseline route must call the guard');
});

test('CI rejects a baseline move on a pull request', () => {
  const wf = read('.github/workflows/compare.yml');
  assert.match(wf, /compare\.baseline\.json/, 'CI must name the baseline file');
  assert.match(wf, /pull_request/, 'CI must guard pull requests');
});
