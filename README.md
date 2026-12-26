# AEC Forge

A plan goes in. Six agents build architecture, structure and services on the same
model, clash them, resolve what they can, and document the result. Sheets and a
measured bill come out. Nothing is traced by hand.

    npm install
    npm test
    npm start

Then open http://localhost:3000. Press **Run**. Press **Walkthrough** to fly the
corridor.

## Run

Requires Node 20 or newer. No API key: every agent falls back to the deterministic
planner when no model is configured, so a fresh clone produces the same model on
every machine.

| Command | What it does |
| --- | --- |
| `npm start` | Serve the app on http://localhost:3000 (`PORT` overrides) |
| `npm test` | The whole suite, no network |
| `npm run compare` | Gate fixture regressions against `compare.baseline.json` |
| `npm run compare:update` | Re-cut the baseline after a deliberate fixture change (main only) |
| `npm run audio:render` | Render the lesson + walkthrough audio (μ-law 8 kHz; `--pcm` / `--tts` widen it) |
| `npm run audio:commit-check` | Fail if the committed audio set is missing, partial or not the μ-law render |
| `npm run audio:hq` | Build the wide-band PCM bundle (`audio-hq.zip`) for a release asset |
| `npm run tag <version>` | Cut the annotated release tag once the block is signed (refuses a dirty tree) |
| `npm run hooks:install` | Point git at `.githooks/` so the pre-push tag check runs — once per clone |

Plan a run from the shell:

    GET  /fixtures            list the built-in plans
    POST /run                 {"fixture":"mall"} for the 120 × 40 m retail plate
    GET  /sheets.dxf          the same plate back out as DXF
    GET  /clashes.bcf         the run's open exceptions as a BCF report

`demo` is the default and is small enough to read in one screen. `mall` is the
realistic load: 19 rooms, food court, anchor, plant core, wet services. `stack`
is two storeys over one footprint. Its single corridor still walks: the camera
path spans the corridor when a plate offers only one circulation room.

The compute routes cost real CPU, so `/run`, `/boq.csv`, `/boq.xlsx`,
`/sheets.pdf`, `/sheets.dxf` and `/clashes.bcf` sit behind a signed `HttpOnly`
session cookie and a per-session run budget; an over-budget caller gets a `429`
with `retryAfter`. A finished run is replayable at `GET /run/:id`, listed at
`GET /runs`, and two runs diff at `GET /runs/diff?a=<id>&b=<id>`.

The browser app drives the same pipeline end to end at `/`. `/walkthroughs` is a
guided tour of that app: nine steps — plan intake, six agents, run, clash
detection, resolve, sheets, bill of quantities, walkthrough, plan-in/model-out —
driven by real clicks on the real UI and narrated from the run's own stage
events, so what you watch is the software at work, not a mock.

## Sheets

A finished run produces ten sheets, in order — a coordination plan plate first,
then the disciplines and their schedules:

| Sheet | Content |
| --- | --- |
| C-001 | Level 01 coordination plan — every discipline, the legends, this run's element count, one marker per open clash, a key plan |
| A-101 | GA plan — dimensions, room tags, door tags |
| A-102 | Reflected ceiling plan |
| S-201 | Structural framing |
| M-301 | Services |
| D-501 | Door schedule, cross-referenced to A-101 |
| W-701 | Window & glazing schedule — one line per glazed opening |
| F-601 | Finishes & materials schedule — one line per room finish |
| E-801 | Equipment schedule — one line per kit item |
| Q-401 | Bill of quantities, measured after resolution |

Each sheet carries a revision (`A`…`Z`, then `AA`); reissuing a sheet bumps the
letter and keeps the copy it superseded, and a reissued sheet prints a revision
cloud. The whole issue set prints to a single PDF, one page per sheet number, at
`GET /sheets.pdf`; the bill downloads as CSV (`/boq.csv`) or XLSX (`/boq.xlsx`)
off the same done payload. Sheets print in the chosen locale (`en` or `de`) via
`server/lib/i18n.js`.

## Levels

A plan is a **stack of storeys**. Each room carries a level, every element is
lifted a whole storey (`LEVEL_H`), clash detection runs per storey (a service
never picks up a host through a slab), the walkthrough climbs between floor
plates, and the sheet set names its level — `01` for a single plate, the span
`01–02` for a stack. A single-storey plan is level 0 and reads exactly as it did
at 1.0.0. The `stack` fixture is two storeys over one 48 × 19 m footprint.

## CAD round-trip

The planner reads DXF/DWG in; the same plate goes back out with
`GET /sheets.dxf`, and the run's open exceptions become a BCF-style report at
`GET /clashes.bcf` — a `bcfzip` with one topic, markup and a viewpoint per open
exception — so coordination travels back into a BIM tool.

## Run analysis

Every run is stored with a light element snapshot and its clash list. Two stored
runs diff at `GET /runs/diff?a=<id>&b=<id>` into elements **added**, **removed**
and **moved** and clashes **resolved** and **opened**; the comparison dashboard
(`/compare-page`) renders that diff with a before/after clash plate.


## Workflows

The five workflows the offer promises, each with a live demonstration at
`/examples/` that runs the real pipeline over SSE against any fixture and renders
the artefact the workflow promises:

| # | Workflow | Skill | Sheet |
| --- | --- | --- | --- |
| 1 | Plan to massing | `02-massing-from-plan` | A-101 |
| 2 | Documentation set | `03-documentation-sheets` | A-101 → Q-401 |
| 3 | Interior automation | `06-interior-automation` | A-101 |
| 4 | Walkthrough camera | `05-walkthrough-camera` | — |
| 5 | Project tasks | `04-boq-takeoff` | Q-401 |

`GET /workflows` returns the same list. The example pages are presented as the
offer's **Workflow Example #1–#5**; each names the catalogue example it answers
and the artefact that proves it.

## Skills

Six skill files live in `skills/`, one per stage of the pipeline, and are served
verbatim at `GET /skills/<name>`:

| Skill | What it does |
| --- | --- |
| `01-plan-intake` | Read a plan (JSON or DXF/DWG) into the intake contract |
| `02-massing-from-plan` | Turn the plate into rooms, columns and a grid |
| `03-documentation-sheets` | Lay out the titled sheets, dimensions, tags and schedules |
| `04-boq-takeoff` | Measure the model and price it from the brief's rates |
| `05-walkthrough-camera` | Build a camera path from the plan's circulation |
| `06-interior-automation` | Set furniture, partitions and door swings from program |

Each skill also has a written narration script under `skills/narration/`; the
lesson pages print that script word for word, and a test holds the two in step.

## Audio lessons

The nineteen syllabus lessons each carry a rendered audio track and a transcript, and the
walkthrough carries a narration cued to its own waypoints — one track per fixture, cut from
the walk so the voice and the camera cannot separate.

```
npm run audio:render            # offline voice, μ-law, 8 kHz
npm run audio:render -- --pcm   # wideband 16-bit, ~5× the bytes
OPENAI_API_KEY=… npm run audio:render -- --tts   # provider voice
```

The offline path is a formant synthesiser with no dependencies: deterministic, intelligible,
and obviously synthetic. The provider path writes real voice for the same slugs. Captions
render from the cue sheet, so a walkthrough is usable muted.

**Production voice recipe.** Render the wideband set once with a provider voice, then ship
it as a release asset rather than in git:

```
OPENAI_API_KEY=… npm run audio:render -- --tts --pcm
# publish audio/ as a GitHub release asset alongside the tag
```

`npm run audio:hq` builds that bundle from the offline renderer instead — wide-band
PCM zipped as `audio-hq.zip`, ready for `gh release upload <tag> audio-hq.zip` (pass
`--upload <tag>` to push it straight up). Either way the committed μ-law set stays the
checkout default; `npm run audio:commit-check` refuses a partial or wrongly-encoded set.

A listener on an older release falls back to the committed μ-law set automatically — the
manifest carries `rendered` and `codec`, and the player reads whichever is present.

## Course surfaces

| Route | Content |
| --- | --- |
| `/masterclass` | The offer page, catalogue copy, skill downloads, seat counter and enrolment capture |
| `/syllabus` | The five-module · 19-lesson course syllabus |
| `/learn` | Six lesson modules plus the resolver lesson; module 1 is a free preview, the rest unlock with an enrolment reference |
| `/certificate?ref=AEF-0001` | Attendance certificate, server-rendered at `/certificate/:ref` |

Enrolment is in-memory with a three-seat cap, matching the offer's "last 3
seats left". `POST /enrol` reserves, `GET /seats` reports the counter,
`GET /enrol/:ref` reads the record back.

## How resolution works

Clashes are found against a spatial index with one grid per discipline family,
so a service only queries the host buckets it can actually clash with; the
compare gate budgets the candidate count each fixture may produce. Each clash
walks a ladder — lower, reroute on x, reroute on y, shrink (never past the duct
velocity limit), raise into the void — and keeps a move only if a local re-check
drops the count, the element stays inside the plate, and headroom survives. Six
passes, eight moves per element. What the ladder cannot fix is reported as one
exception per surviving clash, with a reason, never silently dropped. Runs are
seeded from the plate and echoed in the result, so two runs of the same plate
agree element-for-element.

## Limits

- **Scope is a stack of rectilinear storeys.** IFC round-trip, structural analysis, a live
  cost database and multi-user editing are each their own product and are not here.
- **The bill is measured, not tendered.** Quantities come from geometry and rates
  from the brief; the tie-out to `boq.total` is exact, but it is not a cost plan.
- **Clash detection is axis-aligned.** Hosts and services are boxes or swept
  polylines; a true solid-BREP intersection is out of scope, so curved geometry is
  approximated to a chord tolerance.
- **Enrolment and run history are in-memory / on-disk, not a database.** They reset
  with the process (runs persist under `runs/`, dropped from git).
- **The planner is deterministic by default.** It is not a large model; when no
  model is configured the run is reproducible on purpose, not "AI-free".
- **DXF import reads `ENTITIES` and `BLOCKS`.** DWG needs an installed converter
  (LibreDWG `dwg2dxf` or ODA File Converter; `DWG2DXF_BIN` overrides discovery).
- **The offline voice is telephone-grade.** μ-law at 8 kHz with a rule-based synthesiser
  behind it. Fine as a lesson bed, not a voice-over. `--pcm` and `--tts` are the way out,
  and the transcripts are the source either way.

## Tests

Forty-eight files, run with `npm test`. Nothing in the suite touches the network.
`npm run compare` gates fixture regressions against `compare.baseline.json`;
after a deliberate fixture change, re-cut the baseline with
`npm run compare:update` — and only on `main`, which the guard enforces.

## Layout

    public/     app, viewer, lessons, masterclass, syllabus, examples, certificate
    server/     pipeline, agents, geometry, clash, resolve, drawings, fixtures, i18n, auth, enrol
    scripts/    compare, thresholds, sheets-pdf, dwg2dxf, history
    skills/     the six skill files and their narration scripts
    test/       the suite

## Build order

Shipped over 15 weeks, one branch per week, failing test first, never starting a
week on a red gate. Content first (catalogue parity), then the engine backlog
(B-01…B-25), then hardening and the 1.0.0 release. The plan of record is
[ACTION PLAN.md](ACTION PLAN.md); the closed engine items are in
[docs/backlog.md](docs/backlog.md). The week-by-week build — branch, failing test,
files and gate, one week per file — is the [weeks/](weeks/00-index.md) series.

The design notes behind that work sit alongside the plan: the [v1.1 cycle
plan](ACTION PLAN v1.1.md), the [void audit](docs/void-audit.md) (default the
plate to zero), the [B-04 rollback note](docs/design/B-04-rollback.md), the
[audio-lessons design](docs/design/audio-lessons.md), and the
[baseline-commit template](docs/baseline-commit.md) (`git config commit.template
docs/baseline-commit.md`). Baseline drift is read with `npm run baseline:diff`.

## Standing orders

These hold for every working session, and the log that proves them lives in
[creat.md](creat.md).

1. **Session log, every 12 minutes** — the working session is logged in
   [creat.md](creat.md) and refreshed at least every 12 minutes; this section is
   the pointer to it.
2. **Folders are kept** — directories are never deleted, even when empty.
3. **Assets stay** — the `CODE JUNCTION/` transcripts and attached assets stay on
   disk at the repo root (gitignored, not shipped).
