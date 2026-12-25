# 01 — Plan intake

The intake module is the only place a plan is allowed to be ambiguous, and it is
still the strictest file in the repo. Everything downstream trusts the room ids,
programs and bounding box it produces.

## Shape

`normalise(raw)` returns `{ id, name, rooms, bbox, gridLines }`. Rooms carry
`id`, `name`, `program`, `poly`, `area` in mm². Programs come from a closed set:
`office`, `retail`, `wet`, `plant`, `circulation`, `storage`.

## Rules

- A room without a program is a hard failure. Do not default it to office.
- The bounding box is derived from the room polygons, never supplied.
- Areas are computed from the polygon with the shoelace formula, in mm².
- Polygons must be closed and non-self-intersecting; `chainSegments` repairs
  the common open-polyline case from traced plans.

## Why it matters

A misplaced bounding box moves every dimension chain, every sheet crop and the
walkthrough path. A defaulted program changes the door rating on D-501 and the
rate multiplier on Q-401. Intake errors do not stay at intake.

## Checkpoint

`npm test -- test/plan.test.js` — a room with no program must throw.
