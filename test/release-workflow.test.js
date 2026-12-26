import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const wf = readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8');
const log = readFileSync(new URL('../creat.md', import.meta.url), 'utf8');

test('the sign-off block gates the publish job', () => {
  assert.match(wf, /^ {2}signoff:$/m);
  assert.match(wf, /^ {2}publish:$/m);
  assert.match(wf, /needs: signoff/);
});

test('a pending second reader fails the job', () => {
  assert.match(wf, /second reader — pending/);
  assert.match(wf, /an early tag is recorded, not published/);
});

test('every key in the block is required, not just the signature', () => {
  for (const key of ['Commit:', 'Suite:', 'Compare:', 'Limits parity:', 'Pack:', 'Fresh clone:', 'Signed:']) {
    assert.ok(wf.includes(`"${key}"`), `workflow does not require ${key}`);
  }
});

test('release notes come from the log, not a blank box', () => {
  assert.match(wf, /--notes-file notes\.md/);
  assert.match(wf, /gh release create/);
});

test('the workflow may write, because it publishes', () => {
  assert.match(wf, /^permissions:\n {2}contents: write$/m);
});

test('the log template carries all six record lines', () => {
  const tpl = /### Template\n([\s\S]*?)```\n/.exec(log)?.[1] ?? '';
  for (const key of ['Commit:', 'Suite:', 'Compare:', 'Limits parity:', 'Pack:', 'Fresh clone:', 'Signed:']) {
    assert.ok(tpl.includes(`- ${key}`), `template is missing ${key}`);
  }
});
