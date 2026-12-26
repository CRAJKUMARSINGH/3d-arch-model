import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../public/masterclass.html', import.meta.url), 'utf8');
const log = readFileSync(new URL('../creat.md', import.meta.url), 'utf8');

test('the workflow section is measured, one row per workflow', () => {
  for (const wf of ['1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq']) {
    assert.ok(page.includes(`data-wf="${wf}"`), `workflow ${wf} has no hook`);
  }
  assert.ok(page.includes('id="wfMove"'), 'the movement table is missing');
});

test('the offer page reads one table, not five', () => {
  assert.equal((page.match(/class="wf-move"/g) || []).length, 1, 'one table only');
  assert.match(page, /<caption>What each workflow last moved/);
});

test('an empty store says so and still links the run', () => {
  assert.match(page, /Run the pipeline to fill this in/);
  assert.ok(page.includes('/examples/${wf}.html'), 'every row links its example');
});

test('the release log records a signature pair per tag', () => {
  assert.ok(log.includes('## Release log'), 'the log section is missing');
  assert.match(log, /- Signed: author — .+ · second reader — .+/);
  assert.ok(log.includes('A block missing a signature is a tag made early'), 'the early-tag rule is stated');
});
