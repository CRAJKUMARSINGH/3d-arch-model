import test from 'node:test';
import assert from 'node:assert/strict';
import { current, issue, history, reset } from '../server/lib/revisions.js';

test('a sheet that has never been issued sits at revision A', () => {
  reset();
  assert.equal(current('A-101'), 'A');
});

// B-18: reissuing a sheet bumps its revision and keeps the copy it superseded,
// so the issue register can always show what a sheet replaced.
test('reissuing bumps the revision and keeps the superseded copy', () => {
  reset();
  assert.equal(issue('C-001', { title: 'Coordination plan', date: '2026-12-26' }).rev, 'A');

  const second = issue('C-001', { title: 'Coordination plan', date: '2026-12-27' });
  assert.equal(second.rev, 'B');
  assert.equal(current('C-001'), 'B');
  assert.deepEqual(history('C-001'), [{ rev: 'A', title: 'Coordination plan', date: '2026-12-26' }]);
});

test('revisions run A to Z and then AA', () => {
  reset();
  let rev = '';
  for (let i = 0; i < 26; i++) rev = issue('X', {}).rev;
  assert.equal(rev, 'Z');
  assert.equal(issue('X', {}).rev, 'AA');
});

test('each sheet keeps its own register', () => {
  reset();
  issue('A-101', { title: 'GA plan' });
  assert.equal(current('A-101'), 'A');
  assert.equal(current('M-301'), 'A');
  issue('M-301', { title: 'MEP plan' });
  issue('M-301', { title: 'MEP plan' });
  assert.equal(history('A-101').length, 0);
  assert.equal(current('M-301'), 'B');
});
