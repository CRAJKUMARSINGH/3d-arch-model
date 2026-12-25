# B-04 — Rollback of out-of-order moves

Priority: P0, first item. Effort: L. Blocks: any claim that a resolved run is
internally consistent.

## Problem

Pass 4 can invalidate a clearance established on pass 1. Nothing detects it. A
duct lowered on pass 1 to 2450 mm, then a beam rerouted over it on pass 4, leaves
a run that reports both clashes resolved and physically cannot be built. The
`open` count is therefore not trustworthy, which is why the ceilings above are
provisional until this lands.

## Options

1. **Transactional passes.** A pass commits or discards whole. Simple, but a
   single bad move throws away up to five good ones and the resolver stalls.
2. **Dependency edges.** Every action records what it depends on; a change
   reverts its dependents transitively. Correct, expensive, and the graph is a
   full coordination model this codebase does not have.
3. **Validate-then-commit with a revert ledger.** Every accepted action stores
   before/after. At the end of each pass, re-run `blocked()` over every
   previously accepted element. Any action now invalid is reverted in reverse
   acceptance order and its clash returns to `remaining`.

Chosen: 3. It is O(ledger) per pass, bounded, and needs no new model.

## Invariants

- A revert restores the exact prior `aabb`, not a recomputed one.
- Reverts run newest-first, so a chain of dependent moves unwinds in order.
- `resolved` is net of reverts. `done` gains `reverted`.
- A reverted clash's pair attempt count is not refunded — otherwise an
  oscillating pair loops forever.

## Termination

Two guards. Reverts are capped at four per pass; beyond that the pass is
abandoned and the remaining clashes get `no net progress`. And a state hash of
all service boxes is compared across passes — a repeat means oscillation and the
loop breaks.

## Failure modes to test

- a pass-4 move invalidates a pass-1 clearance: the pass-1 action reverts and its
  clash reappears in `remaining`
- `resolved + open + reverted === clashes` after any run
- an oscillating pair terminates inside the pass cap
- the ledger never exceeds accepted actions

## What this does not fix

Routing. A reverted move restores a box, not a path; B-09 is still the answer to
bent services. And rollback makes runs slower, so B-01 lands before this is
tuned rather than after.
