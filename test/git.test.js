import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, tag } from '../scripts/git.js';

test('describe always returns string fields', () => {
  const c = describe();
  assert.equal(typeof c.sha, 'string');
  assert.equal(typeof c.branch, 'string');
  assert.equal(typeof c.dirty, 'boolean');
});

test('a dirty commit is tagged', () => {
  assert.equal(tag({ sha: 'abc1234', dirty: true }), 'abc1234*');
  assert.equal(tag({ sha: 'abc1234', dirty: false }), 'abc1234');
});
