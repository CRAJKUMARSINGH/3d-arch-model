import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const check = read('scripts/tag-check.js');
const hook = read('.githooks/pre-push');

test('the tag check requires both signatures', () => {
  assert.ok(check.includes('second reader has not signed'), 'a pending reader must refuse');
  assert.ok(check.includes('Signed line needs both parties'));
});

test('the check covers every line of the block, not only the signature', () => {
  for (const key of ['Commit:', 'Suite:', 'Compare:', 'Limits parity:', 'Pack:', 'Fresh clone:', 'Signed:']) {
    assert.ok(check.includes(`'${key}'`), `tag-check does not require ${key}`);
  }
});

test('a pending changelog entry refuses as well as a pending block', () => {
  assert.ok(check.includes('Sign-off pending'), 'the changelog marker is checked');
  assert.ok(check.includes('is still marked Sign-off pending'));
});

test('the version must match the package', () => {
  assert.ok(check.includes('package.json is'), 'a mismatched tag is refused');
});

test('tagging by hand still hits the hook', () => {
  assert.ok(hook.includes('refs/tags/v*'), 'only tags are checked');
  assert.ok(hook.includes('scripts/tag-check.js'), 'the hook runs the same check');
  assert.match(hook, /\[ "\$remote_sha" = "\$zero" \]/, 'an existing tag is not re-checked');
});

test('the tag is annotated and the tree must be clean', () => {
  const script = read('scripts/tag.js');
  assert.ok(script.includes("'status', '--porcelain'"), 'dirty trees are refused');
  assert.match(script, /'tag', '-a'/, 'tags are annotated');
});
