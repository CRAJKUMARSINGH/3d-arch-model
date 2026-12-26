# AEC Forge — 15-week action plan

Goal: take the repo from "six-week build complete" to the full catalogue —
software and lessons — with every backlog item closed or explicitly rejected.

Gate for every week: `npm test && npm run compare` green, and any baseline
move gets its own commit in the shape of `docs/baseline-commit.md`.

Source of truth for scope: `docs/backlog.md` (B-01…B-25) and the masterclass
catalogue — five workflows, five ready-made skills, six-agent coordination,
six sheets, measured BOQ, walkthrough camera, lesson track.

## Week 1 — P0: trustworthy resolution (B-04)

Implement the revert ledger from `docs/design/B-04-rollback.md`:
validate-then-commit, newest-first reverts, exact `aabb` restore, reverts
capped at four per pass, service-box state hash for oscillation, pair
attempts not refunded. `done` and compare rows gain `reverted`;
`resolved + open + reverted === clashes` on every fixture.

Tests: pass-4 invalidation reverts a pass-1 clearance; oscillating pair
terminates; ledger never exceeds accepted actions.

## Week 2 — P0: detection cost and door rating (B-01, B-08)

B-01: bucket `detect()` by discipline pair so candidate counts stay under a
ceiling at mall scale; assert `grid.stats` in `clash.test.js`.
B-08: door rating takes the higher of both rooms' programs — a door across a
compartment boundary cannot come out `FD30` when one side is `wet`.

## Week 3 — P0: buildable interiors (B-07, B-25)

B-07: furniture keeps clear of door swings; clearance test per room with a
door in `interiors.test.js`.
B-25: `test/lib/fixtures/crowded.js` gains the three-agents-one-cell case;
all resolver rungs exercised against it.

## Week 4 — P1: routed services (B-09)

Reroutes become polylines with bends, priced as fittings on the rate card.
The takeoff stops over-running on straight-line boxes. This is the largest
single fidelity item; design note first.

## Week 5 — P1: engineering checks and DXF fidelity (B-10, B-11)

B-10: duct velocity on the rate card; a shrink that pushes velocity over
6 m/s is rejected.
B-11: DXF importer handles bulges (done), splines, and block references —
explode blocks, approximate splines to tolerance.

## Week 6 — P1: DWG intake (B-12)

DWG sidecar via ODA or LibreDWG behind the same `parsePlan` contract;
`.dwg` uploads route through it. Document the external dependency.

## Week 7 — P1: walkthrough and determinism (B-13, B-14)

B-13: per-program eye height and dwell, ease in/out on corners — reads as a
walk, not a fly-through.
B-14: agents seeded from the brief; counts identical across two runs,
asserted in `pipeline.test.js`.

## Week 8 — P1/P2: sheets that can be issued (B-18, B-23)

B-18: revision block and issue date on every sheet; `rev` on `done`;
superseded copies kept.
B-23: viewer keyboard orbit and `prefers-reduced-motion` path.

## Week 9 — P2: a real bill (B-15, B-16)

B-15: labour, plant and preliminaries split — three columns per row,
prelims as a percentage line.
B-16: `/boq.csv` and `/boq.xlsx` on the done payload.

## Week 10 — P2: issue sets and locale (B-17, B-24)

B-17: `/sheets.pdf` headless pass, one file per sheet number.
B-24: locale bundle for title block and notes — metric sheets readable
outside the UK.

## Week 11 — P3: platform hardening (B-19, B-20, B-21)

B-19: run id, `runs/` on disk, `/run/:id` replay — runs survive reload.
B-20: signed cookie and per-session rate limit on `/run`.
B-21: 15 s SSE heartbeat, client reconnect with `Last-Event-ID`.

## Week 12 — P3: baseline hygiene (B-22)

Baseline per branch, merged on main only; `compare.baseline.json` stops
being a merge-conflict magnet.

## Week 13 — Lessons: complete the module track

Audit `skills/01–06` against the catalogue: each skill gets inputs,
procedure, failure modes and a checkpoint that actually runs. Fill any
module the catalogue promises but the repo lacks; update `learn.html`
progress keys and `masterclass.html` syllabus to match.

## Week 14 — Lessons: assessment and capstone

Capstone fixture run end-to-end from the lesson track: intake → agents →
resolver → sheets → BOQ, with the expected numbers written down. Add the
final module tying the five workflows together; verify every `/skills/:name`
route serves its file.

## Week 15 — Final gate and release

Full suite green, `npm run compare` inside every threshold, CI compare job
passing on main, README run section accurate, backlog table updated with
closed ids. Tag the release.

## Explicitly not doing

IFC round-trip, structural analysis, live cost database, multi-user editing
— each is its own product (per `docs/backlog.md`).
