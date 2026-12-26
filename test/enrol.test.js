import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../server/lib/enrol.js';

test('a missing name is refused, not defaulted', () => {
  const store = createStore();
  assert.throws(() => store.enrol({ email: 'a@b.co' }), /Name is required/);
});

test('a malformed email is refused', () => {
  const store = createStore();
  assert.throws(() => store.enrol({ name: 'Rajkumar', email: 'not-an-email' }), /valid email/);
  assert.throws(() => store.enrol({ name: 'Rajkumar', email: '' }), /valid email/);
});

test('a valid reservation gets a stable reference and round-trips', () => {
  const store = createStore();
  const rec = store.enrol({ name: '  Naman Mehta ', email: 'Naman@Example.COM ' });
  assert.match(rec.ref, /^AEF-\d{4}$/);
  assert.equal(rec.name, 'Naman Mehta');
  assert.equal(rec.email, 'naman@example.com');
  assert.deepEqual(store.get(rec.ref), rec);
});

test('the seat counter tracks the cap and the third seat closes the list', () => {
  const store = createStore({ seats: 3 });
  assert.deepEqual(store.seatInfo(), { seats: 3, taken: 0, left: 3 });

  store.enrol({ name: 'One', email: 'one@b.co' });
  store.enrol({ name: 'Two', email: 'two@b.co' });
  assert.equal(store.seatInfo().left, 1);

  store.enrol({ name: 'Three', email: 'three@b.co' });
  assert.deepEqual(store.seatInfo(), { seats: 3, taken: 3, left: 0 });

  assert.throws(() => store.enrol({ name: 'Four', email: 'four@b.co' }), /No seats left/);
  assert.equal(store.seatInfo().taken, 3, 'a refused enrolment must not take a seat');
});

test('an unknown reference is a miss, not a throw', () => {
  const store = createStore();
  assert.equal(store.get('AEF-9999'), null);
});
