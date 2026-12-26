# Release checklist

Run in order. Steps 1–6 are mechanical and `npm run release` fails on any of them;
7–12 need a human and a signature. **A release is not tagged until every line is
signed.**

- [ ] **1. Clean tree.** `git status --porcelain` is empty on the release branch.
- [ ] **2. Suite green.** `npm test` — 0 fail, 0 skip.
- [ ] **3. Compare within baseline.** `npm run compare`.
- [ ] **4. Version matches.** `package.json` version equals the newest `CHANGELOG.md` heading.
- [ ] **5. Limits parity.** The new entry's `Limits` block lists every README limit,
      in README order, one line each.
- [ ] **6. Strikes name their lifter.** Every struck limit carries `— lifted here`
      or `— closed here` and the entry names the backlog item that did it.
- [ ] **7. Nothing shipped by accident.** `npm pack --dry-run` excludes `runs/`,
      `audio/`, `CODE JUNCTION/`, `compare-history.json`.
- [ ] **8. Second read.** Hand `docs/second-reader.md` and the previous tag to a
      second person, who is not the author and has not seen this branch. Their
      verdict is written in the release block. **A pending reader blocks the tag.**
- [ ] **8a. Fix and re-read.** Every fail from step 8 goes back whole, not item by
      item. The reader reads again; a third pass means the release is too big.
- [ ] **9. Offer parity.** `test/site.test.js` still passes: the catalogue blocks,
      the 19 lessons, the seat line, the disclaimer.
- [ ] **10. Fresh clone.** `git clone` to a temp dir, `npm install && npm test && npm start`,
      press Run and Walkthrough once.
- [ ] **11. Tag.** `git tag -a v<version> -m "<one line>"` on the release commit only.
- [ ] **12. Log it.** Copy the block template from `creat.md`, fill all seven lines
      from the `npm run release` output and step 8's verdict, and keep the
      `second reader — pending` wording until they sign. Never backfill a name.

Signed: ________ (author)   ________ (second reader)
