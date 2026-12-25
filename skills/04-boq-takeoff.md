# 04 — Bill of quantities

Workflow five. The bill is measured, not estimated: quantities come from geometry
that survived the resolver.

## Rules

- Take off from the resolved model, never from the pre-clash model. Ducts that
  were rerouted have different lengths.
- Rates live in the brief and are applied once, by multiplier, in the pipeline.
- Contingency is ten percent of subtotal, always, and is its own line.
- Every row carries a code, a description, a quantity and a rate. No row is a
  lump sum.

## Why after the resolver

A bill taken off before resolution prices duct runs that will move, beams that
will be lowered, and risers that will be re-routed. The delta is usually small
and occasionally a whole trade.

## Checkpoint

`npm test -- test/boq.test.js` — totals must equal the sum of rows, and the
contingency must be exactly ten percent.
