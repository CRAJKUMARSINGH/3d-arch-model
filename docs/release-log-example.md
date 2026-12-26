# A read that found something — worked example

Fictional release, real shape. `v1.2.0` moves enrolment to a database. The read
below is what step 8 looks like when it is done properly, including the fail.

## The block, first draft (author's)

```markdown
### v1.2.0 — 2027-01-14

- Commit: `8c31d0f` · branch `main` · tag not yet cut.
- Suite: **341 pass / 0 fail**.
- Compare: within baseline, tolerance 0, demo / clinic / mall / stack.
- Limits parity: 7 of 7, two struck with their lifter (storeys → multi-storey
  levels; in-memory enrolment → B-26 SQLite store).
- Pack: exclusions confirmed.
- Fresh clone: install, test, start, Run, Walkthrough.
- Signed: author — C.R.A. · second reader — pending.
```

## The read

**0–4 · diff, narrowed.** Three files, in order. `README.md` loses two bullets and
gains one. `CHANGELOG.md` strikes limits 1 and 4. `test/` gains `store.test.js`
and loses nothing.

**4–12 · struck limits, paraphrased.**

1. *Storeys.* A user can no longer assume one plate. — replaced by a storey stack
   with per-storey clash and a climbing walk. Diff shows `level` on every element,
   `LEVEL_H`, and the `stack` fixture. **Pass.**
2. *In-memory enrolment.* A user can no longer assume the seat counter resets on
   restart. — replaced by a persisted store with a migration on boot. Diff shows
   `server/lib/store.js` and `enrol.js` reading through it. **Pass.**
3. *Axis-aligned clash.* Also struck, attributed to "B-27 solid BREP". Diff in
   `server/lib/clash.js` is three lines — and they are all comments.

**12–16 · three questions.**

1. Every README limit present, same order. Yes — but the README was edited in the
   same commit, so parity passing proves nothing on its own.
2. Does each struck limit name a backlog item whose change is in this diff? 1 and
   4 yes. **3 no** — comments are not a BREP.
3. Any test lost an assertion? `assert` count 604 → 604. No.

**Verdict: fail.** Limit 3 was struck for work that has not landed.

## The fix (author's)

- `Limits` line 3 restored to standing, `B-27` removed from the entry.
- Parity now reads 7 of 7, one struck.

## The re-read

One line to check, not seven. Limit 3 stands, unstruck. The other six unchanged.

**Pass.** Signed:

```markdown
- Signed: author — C.R.A. · second reader — R.K.
```

## What made this cheap

The reader never opened the app, never re-ran the suite, and never argued about
whether a BREP is worth having. They compared one claim — "this boundary is gone"
— against one diff, and it did not hold.

## The failure mode this example is against

An author who strikes a limit because the *next* release will lift it. The list
then describes a product that does not exist, and every later read inherits the
error.
