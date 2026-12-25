# Backlog — Week 7 onward

Week 6 closes the six-week build. Everything below is post-gate work.

**How to pick up an item:** one branch per item, failing test first, gate is
`npm test && npm run compare`. Items marked **P0** block any claim that the
pipeline output is trustworthy; do those before demo work.

Tiers: P0 correctness · P1 fidelity · P2 output · P3 platform.
Effort: S < half day · M < two days · L needs a design note first.

## P0 — correctness

| ID | Item | Why | Acceptance | Effort |
| --- | --- | --- | --- | --- |
| B-04 | Rollback of out-of-order moves | Pass 4 can invalidate a pass 1 clearance; `open` is untrustworthy until fixed | `resolved + open + reverted === clashes` on every fixture; oscillation terminates | L · [design](design/B-04-rollback.md) |
| B-01 | Bucket `detect()` by discipline pair | Still scans every service against every solid in its cells; mall-scale plates degrade | Candidate count logged in `grid.stats` and asserted under a ceiling in `clash.test.js` | M |
| B-07 | Furniture ignores door swings | Desks land in door arcs, so the plan is not buildable | Clearance test in `interiors.test.js` for every room with a door | M |
| B-08 | Door rating ignores compartment lines | `FD60S` keys off room program only; a door across a compartment boundary can come out `FD30` | Rating takes the higher of both rooms' programs | S |

## P1 — fidelity

| ID | Item | Why | Acceptance | Effort |
| --- | --- | --- | --- | --- |
| B-09 | Rerouted services are translated boxes | No bends, so the takeoff over-runs and the drawing lies | Polyline route per service, bends priced as fittings | L |
| B-10 | Duct shrink has no velocity check | 40% section cut can put the duct over 6 m/s | Velocity on the rate card, reject shrink above limit | M |
| B-11 | DXF importer drops bulges, splines, block refs | Curved shopfronts come in as chords | Bulge-to-arc, block explode, spline approximation to tolerance | L |
| B-12 | No DWG | Half the real submissions are DWG | ODA or LibreDWG sidecar, same `parsePlan` contract | L |
| B-13 | Walkthrough is linear easing at fixed eye height | Reads as a fly-through, not a walk | Per-program eye height and dwell, ease in/out on corners | M |
| B-14 | Agents are unseeded | Counts drift run to run, so the baseline chases noise | Seed in the brief, echoed in `done`, asserted equal on two runs | M |

## P2 — output

| ID | Item | Why | Acceptance | Effort |
| --- | --- | --- | --- | --- |
| B-15 | BOQ has no labour, plant or preliminaries split | Materials-only total is not a cost plan | Three columns per row, preliminaries as a percentage line | M |
| B-16 | No CSV or XLSX export | Nobody takes a bill off a web page | `/boq.csv` and `/boq.xlsx` on the done payload | S |
| B-17 | Sheets are SVG only | Issue sets are PDF | `/sheets.pdf` via a headless pass, one file per sheet number | M |
| B-18 | No sheet revision or issue date | Drawing numbers have no status | Revision block, `rev` on `done`, superseded copies kept | S |

## P3 — platform

| ID | Item | Why | Acceptance | Effort |
| --- | --- | --- | --- | --- |
| B-19 | Every run is ephemeral | Cannot compare a run to itself after reload | Run id, `runs/` on disk, `/run/:id` replay | L |
| B-20 | No auth on `/run` | Open compute | Signed cookie, per-session rate limit | M |
| B-21 | SSE has no heartbeat | Idle proxies close the stream mid-run | 15 s comment frame, client reconnect with `Last-Event-ID` | S |
| B-22 | Baseline is a committed file | Parallel branches fight over it | Baseline per branch, merged on main only | S |
| B-23 | Viewer has no keyboard or reduced-motion path | Cannot be driven without a mouse | Orbit keys, `prefers-reduced-motion` disables the camera path | M |
| B-24 | Sheets are English-only | Metric sheets get read outside the UK | Locale bundle for title block and notes | M |
| B-25 | No fixture with three agents in one cell | The interesting resolver cases are under-tested | `test/lib/fixtures/crowded.js`, all three disciplines overlapping | S |

## Closed

| ID | Closed | How |
| --- | --- | --- |
| B-02 | wk7 | Reroutes re-check every solid and every service in the new footprint at zero tolerance, blocker id recorded |
| B-03 | wk7 | Split into a per-pair attempt cap (2) and a per-element budget (8); capped pairs short-circuit before the ladder |
| B-05 | wk7 | Exceptions keyed by clash id, deleted on accept, sorted numerically; `open` equals `exceptions.length` |
| B-06 | wk7 | Void is a plan property with a per-room override, defaults to 0; rung refuses on a zero-void room |

## Not doing

IFC round-trip, structural analysis, a live cost database, multi-user editing. Each is its own product.
