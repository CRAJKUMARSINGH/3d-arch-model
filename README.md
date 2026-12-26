# AEC Forge

A plan goes in. Six agents build architecture, structure and services on the same
model, clash them, resolve what they can, and document the result. Sheets and a
measured bill come out. Nothing is traced by hand.

## Run

    npm install
    npm test
    npm start

Then open http://localhost:3000. Press **Run**. Press **Walkthrough** to fly the
corridor.

Requires Node 20 or newer. No API key: every agent falls back to the deterministic
planner when no model is configured.

## Fixtures

    GET  /fixtures          list the built-in plans
    POST /run               {"fixture":"mall"} for the 120 × 40 m retail plate

`demo` is the default and is small enough to read in one screen. `mall` is the
realistic load: 19 rooms, food court, anchor, plant core, wet services. Its
single corridor still walks: the camera path spans the corridor when a plate
offers only one circulation room.

## What the run produces

Six sheets, in order:

| Sheet | Content |
| --- | --- |
| A-101 | GA plan — dimensions, room tags, door tags |
| A-102 | Reflected ceiling plan |
| S-201 | Structural framing |
| M-301 | Services |
| D-501 | Door schedule, cross-referenced to A-101 |
| Q-401 | Bill of quantities, measured after resolution |

## The five workflows

1. **Plan to massing** — skill `02-massing-from-plan`
2. **Documentation set** — skill `03-documentation-sheets`
3. **Interior automation** — skill `06-interior-automation`
4. **Walkthrough camera** — skill `05-walkthrough-camera`
5. **Project tasks** — skill `04-boq-takeoff`

Each one has a live demonstration at `/examples/`: the page runs the real
pipeline over SSE against any fixture and renders the artefact the workflow
promises, with a short "why it works" note.

## Course surfaces

| Route | Content |
| --- | --- |
| `/learn` | Six lesson modules, plus the resolver ladder lesson; progress exports and imports as JSON |
| `/syllabus` | The five-module course syllabus |
| `/masterclass` | The offer page, skill downloads, seat counter and enrolment capture |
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

## Tests

Twenty-two files, run with `npm test`. Nothing in the suite touches the network.
`npm run compare` gates fixture regressions against `compare.baseline.json`;
after a deliberate fixture change, re-cut the baseline with
`npm run compare:update`.

## Layout

    public/     app, viewer, lessons, masterclass, syllabus, examples, certificate
    server/     pipeline, agents, geometry, clash, resolve, drawings, fixtures, enrol, certificate
    skills/     the six skill files
    test/       the suite

## Six-week build order

| Week | Ships | Checkpoint |
| --- | --- | --- |
| 1 | Intake contract, `GridIndex` | `npm test -- test/plan.test.js test/index.test.js` |
| 2 | Indexed clash detection | `npm test -- test/clash.test.js` |
| 3 | Resolver, pipeline, SSE | `npm test -- test/resolve.test.js` |
| 4 | Dimensions, six sheets, routes | `npm test -- test/dims.test.js` |
| 5 | Interiors filter, BOQ contract | `npm test -- test/interiors.test.js test/boq.test.js` |
| 6 | Client, comparison pages, CI | `npm test && npm run compare` |

Each week's checkpoint is a gate: do not start the next week on a red one.
