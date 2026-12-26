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

Closed in full — the service model is a polyline with priced bends (B-09), the DXF importer explodes
blocks and approximates splines to a chord tolerance (B-11), and a DWG sidecar feeds the same
`parsePlan` contract (B-12).

## P2 — output

Closed in full — every BOQ line carries a material/labour/plant split and the preliminaries ride as their
own percentage line (B-15), the bill downloads as CSV or XLSX off the done payload (B-16), the issue set
prints to one PDF page per sheet number (B-17), and each sheet carries a revision with its superseded
copies kept (B-18).

## P3 — platform

Closed in full — the compute routes are gated by a signed session cookie and a per-session rate limit (B-20),
the viewer orbits on the keyboard and honours `prefers-reduced-motion` (B-23), the sheets print in the chosen
locale (B-24), and the crowded stress plate puts all three disciplines in one throat (B-25).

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
| B-09 | wk8 | Run services carry a polyline `route` + `profile` with `aabb = routeAabb(...)`; takeoff measures the route and bills a priced fitting per bend; reroutes splice a two-bend jog; drawings emit a `<polyline>` |
| B-11 | wk9 | DXF `BLOCKS` table read; `INSERT` exploded through a 2×3 affine matrix (unit scale + translation/rotation/scale, nested to a depth cap); splines evaluated by De Boor and thinned to a 5 mm chord tolerance |
| B-12 | wk9 | `scripts/dwg2dxf.js` converts DWG via LibreDWG/ODA to DXF and feeds `parsePlan`; `DWG2DXF_BIN` overrides discovery; missing converter/file/exit each fail clearly |
| B-15 | wk10 | Every BOQ line carries the material/labour/plant it consumes, apportioned by discipline and summing to the line total; the takeoff rolls them up and prices preliminaries as their own 7 % line (`11.10`, unit `%`) of the measured works |
| B-16 | wk10 | `toCsv`/`toXlsx` serialise the bill; `GET /boq.csv` and `GET /boq.xlsx` run the pipeline for `?fixture=` and stream it; a dependency-free `server/lib/xlsx.js` writes and reads an OOXML workbook |
| B-17 | wk11 | `scripts/sheets-pdf.js` prints each sheet's title block to its own PDF page (real, extractable text) and reads it back; `GET /sheets.pdf` prints the run's own sheet list |
| B-18 | wk11 | `server/lib/revisions.js` starts each sheet at `A`, bumps on reissue (`A`…`Z`, then `AA`) and keeps the superseded copy; the rev is threaded through the title block and echoed on `done.rev` / `done.sheets[]` |
| B-19 | wk12 | `server/lib/runs.js` slugs a run id from the plate; `runPipeline` stamps `done.id`; `/run` saves the record (model and SVG dropped) to `runs/`; `GET /run/:id` replays it and `GET /runs` lists the store |
| B-21 | wk12 | `server/sse.js` writes a 15 s `: keep-alive` comment frame and stamps every frame with a monotonic `id`; the run stream resumes the numbering from `Last-Event-ID`; the client skips comments and reconnects |
| B-22 | wk12 | `assertBaselineWritable` refuses a baseline write off `main`; the CLI `--update` path and `POST /compare/baseline` both call it, and CI rejects a pull request that touches `compare.baseline.json` |
| B-20 | wk13 | `server/lib/auth.js` issues an `HttpOnly` HMAC-SHA256 session cookie verified with `timingSafeEqual` and holds each session to a fixed run budget per rolling minute (429 + `retryAfter`); `requireSession` gates `/run`, `/boq.csv`, `/boq.xlsx`, `/sheets.pdf` |
| B-23 | wk13 | `public/viewer.js` orbits on the four arrow keys and reads `prefers-reduced-motion`; `playPath` returns early for a visitor who asked for less motion |
| B-24 | wk13 | `server/lib/i18n.js` holds an English and a German bundle; `stringsFor`/`fill` thread it through `drawings.js` and `dims.js`, so `boqSheet(boq, 'A', 'de')` prints German title-block and bill labels |
| B-25 | wk14 | `test/lib/fixtures/crowded.js` converges both MEP agents and the structural frame on one 2 m throat; the resolver fuzz runs it as the fourth plate alongside demo, clinic and mall |

## Not doing

IFC round-trip, structural analysis, a live cost database, multi-user editing. Each is its own product.
