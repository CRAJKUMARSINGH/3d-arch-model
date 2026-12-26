# 04-boq-takeoff

The bill of quantities is measured, not estimated, and the order of work matters more than the arithmetic.

Take off from the resolved model, never the pre-clash model. Ducts that were rerouted have different lengths, beams that were lowered have different volumes, and a bill priced before resolution charges for runs that are about to move.

Rates live in the brief and are applied once, by multiplier, in the pipeline. Every row carries a code, a description, a quantity and a rate. No row is a lump sum. Contingency is ten percent of subtotal, always, and it keeps its own line so you can see it.

Checkpoint: npm test -- test/boq.test.js. Totals must equal the sum of the rows and the contingency must be exactly ten percent.
