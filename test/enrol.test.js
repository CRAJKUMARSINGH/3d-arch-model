import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../server/lib/enrol.js';
import { render, COURSE, INSTRUCTOR, ORG } from '../server/lib/certificate.js';
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('enrolment requires a real name', () => {
  const s = createStore();
  assert.throws(() => s.enrol({ name: ' A ', email: 'a@b.co' }), /Name is required/);
});

test('enrolment requires a valid email and normalises it', () => {
  const s = createStore();
  assert.throws(() => s.enrol({ name: 'Ash', email: 'nope' }), /valid email/);
  const r = s.enrol({ name: 'Ash Rao', email: '  Ash@Rao.COM ' });
  assert.equal(r.email, 'ash@rao.com');
});

test('the seat cap is enforced and reported', () => {
  const s = createStore({ seats: 2 });
  s.enrol({ name: 'One Rao', email: 'one@rao.com' });
  s.enrol({ name: 'Two Rao', email: 'two@rao.com' });
  assert.throws(() => s.enrol({ name: 'Three Rao', email: 'three@rao.com' }), /No seats left/);
  assert.deepEqual(s.seatInfo(), { seats: 2, taken: 2, left: 0 });
});

test('references are sequential and lookups only find real ones', () => {
  const s = createStore();
  const a = s.enrol({ name: 'Ash Rao', email: 'a@rao.com' });
  const b = s.enrol({ name: 'Bee Rao', email: 'b@rao.com' });
  assert.equal(a.ref, 'AEF-0001');
  assert.equal(b.ref, 'AEF-0002');
  assert.equal(s.get(a.ref).name, 'Ash Rao');
  assert.equal(s.get('AEF-9999'), null);
});

test('a record carries an ISO reservation date', () => {
  const s = createStore();
  const r = s.enrol({ name: 'Ash Rao', email: 'a@rao.com' });
  assert.ok(!Number.isNaN(Date.parse(r.at)), 'at must be an ISO date');
});

test('the certificate renders the learner, the course and the instructor', () => {
  const html = render({ ref: 'AEF-0001', name: 'Ash Rao', email: 'ash@rao.com', at: '2026-12-26T00:00:00.000Z' });
  for (const expected of ['Ash Rao', 'AEF-0001', 'ash@rao.com', '2026-12-26', COURSE, INSTRUCTOR, ORG]) {
    assert.ok(html.includes(expected), `certificate is missing ${expected}`);
  }
});

test('the certificate escapes a hostile name', () => {
  const html = render({ ref: 'AEF-0001', name: '<script>alert(1)</script>', email: 'x@y.co', at: '2026-12-26T00:00:00.000Z' });
  assert.ok(!html.includes('<script>'), 'raw script tag leaked into the certificate');
  assert.ok(html.includes('&lt;script&gt;'));
});

test('the server wires the enrolment and certificate routes', () => {
  const server = read('server/index.js');
  for (const route of ["'/seats'", "'/enrol'", "'/certificate/:ref'"]) {
    assert.ok(server.includes(route), `server is missing route ${route}`);
  }
  assert.ok(server.includes("'certificate'"), 'the /certificate page route is missing');
});

test('the certificate page exists and talks to those routes', () => {
  const page = read('public/certificate.html');
  assert.match(page, /\/enrol\//);
  assert.match(page, /\/certificate\//);
  assert.match(page, /window\.print/);
});

// P-26: enrolments persist on disk so seats and certificate references
// survive a restart.
test('enrolments survive a restart when the store has a file', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'enrol-')), 'enrolments.json');

  const first = createStore({ seats: 3, file });
  first.enrol({ name: 'Persistent Rao', email: 'p@rao.com' });

  const second = createStore({ seats: 3, file });
  assert.equal(second.seatInfo().taken, 1, 'the restarted store forgot the seat');
  const rec = second.get('AEF-0001');
  assert.equal(rec.name, 'Persistent Rao');
  assert.equal(second.enrol({ name: 'Next Rao', email: 'n@rao.com' }).ref, 'AEF-0002');
});
