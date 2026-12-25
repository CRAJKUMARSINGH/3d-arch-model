# Baseline acceptance commits

Every change to `compare.baseline.json` is its own commit. A baseline accepted
inside a feature commit cannot be reviewed on its own.

Install the shape: `git config commit.template docs/baseline-commit.md`

## Subject

    test: accept <fixture> baseline (<n> open, <dominant reason>)

## Body

    ## What moved
    <paste `npm run baseline:diff` output verbatim, including fixtures that
    did not change>

    ## Why
    <one or two sentences naming the code change that moved the numbers>

    ## Exception reasons
    <paste the reason tally, one line per reason, with counts>

    ## Checked
    - [ ] `npm test` green
    - [ ] no fixture moved that this change did not touch
    - [ ] every reason string is one the resolver can actually emit
    - [ ] `done.open === done.exceptions.length` on every fixture

    ## Not checked
    <what this commit deliberately leaves open — the backlog ids>

## Example

    test: accept crowded baseline (12 open, all ladder-exhausted)

    ## What moved
    fixture      metric      baseline      current        delta
    ------------------------------------------------------------
    crowded      elements            0          148       +148
    crowded      clashes             0           31        +31
    crowded      resolved            0           19        -19
    crowded      open                0           12        +12 !
    crowded      exceptions          0           12        +12 !

    ## Why
    New stress fixture, single throat, three disciplines. No prior baseline.

    ## Exception reasons
    ladder exhausted        9
    pair attempt cap (2)    3

    ## Checked
    - [x] `npm test` green
    - [x] mall and clinic unchanged
    - [x] all four reasons are emittable
    - [x] open equals exceptions on all three fixtures

    ## Not checked
    B-04 rollback of out-of-order moves. B-06 void depth, so `raise-into-void`
    is accepted on a plate with no void and may be over-counting resolutions.

## Example — void audit

    test: accept clinic and crowded baselines after void audit

    ## What moved
    <paste the diff above>

    ## Why
    B-06 made void explicit and defaulted it to zero. clinic's plan-wide 300 mm was
    optimistic over plant and imaging; those rooms now declare zero. crowded's throat
    declares none at all, so the rung is dead there.

    ## Exception reasons
    clinic   ladder exhausted   6
    clinic   pair attempt cap   2
    crowded  ladder exhausted  13
    crowded  pair attempt cap   3

    ## Checked
    - [x] `npm test` green, including the 15% raise ceiling
    - [x] mall unchanged
    - [x] every zero-void room is plant, imaging, waiting or entrance
    - [x] open equals exceptions on all three fixtures

    ## Not checked
    B-04 rollback. Waiting and entrance zeroes rest on a bulkhead the massing does
    not model, so they are conservative by construction, not measured.
