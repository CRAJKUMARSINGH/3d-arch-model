# Backlog — remaining engine work

The P0 correctness tier and the determinism/fidelity tier below it are closed; what is left is
import fidelity, cost/sheet output and platform work.

**How to pick up an item:** one branch per item, failing test first, gate is
`npm test && npm run compare`. Items marked **P0** block any claim that the
pipeline output is trustworthy; do those before demo work.

Tiers: P0 correctness · P1 fidelity · P2 output · P3 platform.
Effort: S < half day · M < two days · L needs a design note first.

## P0 — correctness

Closed in full — see the Closed table. The resolver's books balance on every plate, detection is
bucketed by discipline pair under a gated candidate budget, doors rate off both rooms, and furniture
keeps every swing clear.

## P1 — fidelity

| ID | Item | Why | Acceptance | Effort |
| --- | --- | --- | --- | --- |
| B-09 | Rerouted services are translated boxes | No bends, so the takeoff over-runs and the drawing lies | Polyline route per service, bends priced as fittings | L |
| B-11 | DXF importer drops block refs | Bulges, splines, arcs and ellipses are in; block/INSERT explode is not | Block explode on the same `parsePlan` contract | M |
| B-12 | No DWG | Half the real submissions are DWG | ODA or LibreDWG sidecar, same `parsePlan` contract | L |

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
| B-04 | wk8 | Validate-then-commit revert ledger; `resolved + open + reverted === clashes` asserted on all four plates, plus a 15-seed fuzz per plate |
| B-01 | wk8 | `PairIndex` buckets solids by discipline family (`archA`/`archB` → one `ARCH` grid); same-discipline hosts are never queried, candidates are counted per pair and gated against the baseline budget |
| B-08 | wk8 | `ratingFor` ranks both rooms' programs and takes the stricter side; schedule rows carry `between` and `programs` |
| B-07 | wk8 | `swingClearances` derives each door's swept quadrant from the partition edge; furniture covered by a swing is not emitted |
| B-14 | wk8 | FNV-1a seed from the plate in the brief, echoed in `planner:done`/`done`; elements sorted by id after the agents join; two-run byte-identity test |
| B-10 | wk8 | Ducts carry a flow rate; the shrink rung refuses any cut whose `ductVelocity` exceeds `RATES.duct.maxVelocity` (6 m/s) |
| B-13 | wk8 | Eye height from the program underfoot, dwell at interior waypoints, turn-gain-weighted timeline; viewer reconciled to the same 1650 mm base |

## Not doing

IFC round-trip, structural analysis, a live cost database, multi-user editing. Each is its own product.
