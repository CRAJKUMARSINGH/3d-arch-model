# Second reader — one page

You are not reviewing the release. You are reviewing **one thing**: whether a
boundary left the product without anybody saying so.

## Why you and not the author

The author knows why each limit was struck. That knowledge is exactly what makes
them a bad reader of it — they will read the intent, not the line. You read the
line.

## What you are given

- The release commit and the previous tag.
- `npm run release` output, already green. You are not re-running it.
- 20 minutes. Not more; if it takes more, the release is not ready.

## The 20 minutes

**0–4 · The diff, narrowed.** Read only these, in this order:

```
git diff <prev-tag>..HEAD -- README.md
git diff <prev-tag>..HEAD -- CHANGELOG.md
git diff <prev-tag>..HEAD -- test/
```

**4–12 · Each struck limit.** For every line in the new `Limits` block carrying
`~~`, write one sentence in your own words saying what a user can no longer
assume, and one sentence saying what replaced it. If you cannot write the second
sentence from the diff alone, the lifter is under-specified — say so.

**12–16 · The three questions.** Answer each in one line:

1. Is every README limit present in the new entry, in the same order? (`npm run
   release` asserts this; confirm it is not passing on a README that was edited
   in the same commit.)
2. Does any struck limit name a backlog item whose change is *in this diff*?
3. Did any test lose an assertion without a matching new one — `grep -c 'assert'
   test/**/*.js` on both sides?

**16–20 · Record.** Write your line in the release block in `creat.md`. If you
are signing a release you would not ship, say so in the block rather than
withholding the signature silently.

## Pass / fail

| You see | Verdict |
| --- | --- |
| A limit gone from both README and the entry | **Fail** — it was deleted, not struck |
| A struck limit with no lifter, or a lifter not in the diff | **Fail** — the boundary left quietly |
| A test's assertion count down with no replacement | **Fail** |
| Wording changed but the boundary still holds | Pass, note it |
| A limit struck and correctly attributed | Pass |

## What you may not do

- Sign from the changelog alone. The README is the list; the changelog is the
  mirror.
- Sign a block that says `second reader — pending`.
- Fix anything. You read; the author fixes and you read again.

## Escalation

Two fails in one release and it goes back to the author whole — not item by item.
A third pass on the same release means the limits list and the release are out of
step, and the fix is a smaller release, not a better read.
