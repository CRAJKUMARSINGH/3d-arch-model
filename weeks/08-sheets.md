---
week: 08
branch: w08-sheets
gate: npm test
depends: 07
closes: [B-17, B-18]
---

## Objective

The ten-sheet issue set, in order, each with a title block and a revision. Reissue
bumps the letter and keeps the copy it superseded.

## Test first — `test/sheets.test.js`

```js
test('the set is ten sheets in order, coordination first', () => {
  const set = drawings(demoPlan(), [], []);
  assert.deepEqual(set.map((s) => s.no), ['C-001', 'A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'W-701', 'F-601', 'E-801', 'Q-401']);
});

test('every sheet carries a title block and a revision', () => {
  for (const s of drawings(demoPlan(), [], [])) {
    assert.ok(s.svg.includes('<title'));
    assert.match(s.revision, /^[A-Z]$/);
  }
});

test('a reissue bumps the letter and keeps the superseded copy', () => {
  const first = drawings(demoPlan(), [], []);
  const again = drawings(demoPlan(), [], [], { supersede: first });
  assert.equal(again.find((s) => s.no === 'A-101').revision, 'B');
  assert.equal(again.find((s) => s.no === 'A-101').superseded[0].revision, 'A');
});
```

## Files

**`server/lib/sheets.js`** — the sheet register, revision counter, and `nextRevision(letter)` that rolls `Z` to `AA`.

**`server/lib/drawings.js`** — one SVG per sheet, `viewBox` from the plate, title block bottom right, revision cloud when `superseded`. `C-001` plots every family with a legend and one marker per clash; `Q-401` tabulates the bill.

## Gate

`npm test`, then `GET /sheets.pdf`-free for now: write the set to `runs/<id>/sheets/` and open one.

## Done when

Ten sheets, right order, revisions monotonic, the superseded copy retained.
