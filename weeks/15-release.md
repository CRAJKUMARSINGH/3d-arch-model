---
week: 15
branch: w15-release
gate: npm test && npm run compare && npm run release
depends: 14
closes: —
---

## Objective

The course surfaces the offer promises, then 1.0.0.

## Test first — `test/release.test.js`

```js
test('the offer page carries the catalogue blocks and the scarcity line', () => {
  const page = readFileSync(new URL('../public/masterclass.html', import.meta.url), 'utf8');
  assert.ok(page.includes('Last 3 Seats left'));
  assert.ok(page.includes('110+ elements'));
  assert.ok(page.includes('this is a visual representation'));
});

test('the syllabus is five modules and nineteen lessons', () => {
  const page = readFileSync(new URL('../public/syllabus.html', import.meta.url), 'utf8');
  assert.equal((page.match(/<li>/g) || []).length, 19);
});

test('enrolment caps at three seats and issues a certificate', () => {
  const store = createEnrolStore({ seats: 3 });
  const refs = [1, 2, 3].map(() => store.enrol({ name: 'A', email: 'a@b.c' }).ref);
  assert.throws(() => store.enrol({ name: 'D', email: 'd@e.f' }), /No seats left/);
  assert.match(render(store.get(refs[0])), /Certificate of Attendance/);
});

test('the package is 1.0.0', () => {
  assert.equal(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, '1.0.0');
});
```

## Files

**`public/masterclass.html`**, **`public/syllabus.html`**, **`public/learn.html`**, **`public/certificate.html`** — the offer, the syllabus, the gated lessons, the certificate.

**`server/lib/enrol.js`** — in-memory, three seats, `AEF-####` refs; `server/lib/certificate.js` renders the certificate server-side.

**`CHANGELOG.md`** — the 1.0.0 entry: what ships, and the Limits section copied across verbatim.

**`README.md`** — Limits and Tests sections, the layout map, the build order pointing at `weeks/`.

## Gate

`npm test && npm run compare`, then tag `v1.0.0` and `npm pack --dry-run` — no `runs/`, no `audio/` cache, no `CODE JUNCTION/`.

## Done when

A fresh clone runs `npm install && npm test && npm start` clean and the certificate renders from a real reference.
