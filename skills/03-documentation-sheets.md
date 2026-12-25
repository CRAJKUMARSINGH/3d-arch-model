# 03 — Documentation sheets

Workflow two. Six sheets, each a pure function of the model, so a sheet can never
disagree with the geometry it draws.

## The set

| Sheet | Function |
| --- | --- |
| A-101 | GA plan, dimensions, room and door tags |
| A-102 | Reflected ceiling plan |
| S-201 | Structural framing |
| M-301 | Services |
| D-501 | Door schedule |
| Q-401 | Bill of quantities |

## Dimensions

Chains are drawn in sheet space and measured in model space. `dims.js` projects
each station to the sheet, ticks it, and prints the model gap in millimetres. A
segment under 700 mm is skipped so the text does not collide; the overall chain
still closes. Text is never scaled with the drawing — the note says "do not
scale" and means it.

## Tags

`doorTags` numbers doors in model order, writes `meta.tag`, and draws a leader to
a hexagon. The schedule reads `meta.tag` in the same pass, so a door cannot
appear on A-101 without appearing on D-501.

## Failure modes

- A dimension chain built from projected values rather than model values reads
  correctly at one scale and lies at every other.
- A tag assigned in the schedule instead of the plan gives two numbering runs.

## Checkpoint

`npm test -- test/dims.test.js`, then open A-101 and D-501 and confirm the tag
counts match.
