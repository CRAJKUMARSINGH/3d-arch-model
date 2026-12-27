# Changelog

All notable changes to AEC Forge. The engine backlog IDs (B-01…B-25) and the
catalogue items (C-01…C-08) are defined in [ACTION PLAN.md](ACTION PLAN.md) and
[docs/backlog.md](docs/backlog.md).

### The rule for Limits

A release's `Limits` block lists every boundary the release ships with, in the
README's order and its words. A boundary is never deleted quietly: the release
that lifts it strikes it here and names the entry that lifted it. A release with
a boundary missing from `Limits` is not releasable.

## [1.2.0] - 2026-12-27

Tagged `v1.2.0`.

An accessibility and hardening pass on top of 1.1.0, and the testing and release
tooling that proves it. Every page now opens with a skip link to its `<main>`,
navigation is a labelled landmark, the enrolment gate and the quiz scores
announce themselves, and a broad reduced-motion block stills animation for
anyone who asks. Three learner personas and a declared coverage floor keep the
learner surface honest.

### Added

- `test/a11y.test.js` — the skip link is the first thing in every page's `<body>`,
  every skip target is `id="main"` (never `/#main`), every `<nav>` is labelled,
  the gate is a `role="status"`, six quiz scores are `aria-live="polite"`, and all
  three stylesheets carry reduced-motion and `:focus-visible` rules.
- `test/personas.test.js` — visitor, learner and returning-learner journeys over a
  declared learner-reachable surface, guarded by a 90% coverage floor.
- A `.skip` link and `id="main"` on all sixteen page shells, `<nav aria-label="Primary">`
  landmarks throughout, and a screen-reader-only drop target that still shows a focus ring.
- `npm run test:coverage` — `node --test` with an enforced 90% line and function floor.

### Changed

- Accessibility and hardening are checked by the suite, not by eye: the a11y and
  persona tests join the run (313 → 380 tests).

### Fixed

- The certificate print-button test no longer pins the literal `\n<main>` tag, so the
  shell can carry an `id` without stranding the check.

### Limits

In README order. No boundary changed in this release.

1. **Scope is a stack of rectilinear storeys.** — unchanged.
2. **The bill is measured, not tendered.** — unchanged.
3. **Clash detection is axis-aligned.** — unchanged.
4. **Enrolment and run history are in-memory / on-disk, not a database.** — unchanged.
5. **The planner is deterministic by default.** — unchanged.
6. **DXF import reads `ENTITIES` and `BLOCKS`.** — unchanged.
7. **The offline voice is telephone-grade.** — unchanged.

## [1.1.0] - 2026-12-26

Tagged `v1.1.0`.

> **Sign-off pending.** The second read (`docs/second-reader.md`, checklist step 8)
> had not happened when this tag was cut. Suite green, compare within baseline,
> limits parity 7 of 7 — one boundary struck and attributed, two lifted. Release
> notes publish on signature; see the block in `creat.md`.

Audio lessons and a narrated walkthrough, and four engine themes on top of the
1.0.0 model: CAD round-trip, multi-storey levels, depth schedules and annotation,
and run analysis. A plan still goes in and sheets and a bill come out — but now
the plate can stack storeys, the issue set carries its schedules and a key plan,
the geometry round-trips back into CAD, and two stored runs can be diffed.

### Added

- Nineteen lesson scripts (`skills/narration/lessons.md`), one per syllabus lesson, with
  audio rendered from each and a transcript beside every player.
- `scripts/render-audio.js`: offline formant synthesis by default, provider voice on
  `--tts`, wideband on `--pcm`; writes a hashed `audio/manifest.json`.
- Cued walkthrough narration, one track per fixture, captions generated from the walk's
  own dwells and programs and overridable per program in `skills/narration/walkthrough.md`.
- `server/lib/speech.js`, `server/lib/mulaw.js`, `server/lib/captions.js`,
  `public/audio-player.js`; `npm run audio:render`.
- Dwells record the program underfoot (`programAt`), so caption and eye height cannot
  disagree.
- **CAD round-trip.** `GET /sheets.dxf` exports the plate back to DXF (the inverse of the
  planner's DXF import) and `GET /clashes.bcf` writes the run's open exceptions as a
  BCF-style report, so coordination travels back into a BIM tool.
- **Multi-storey levels.** A plan is a stack of levels: every element carries a level, the
  plate is lifted a whole storey height, clash detection is per storey (a service never
  picks up a host through a slab), the walkthrough climbs a storey, and the sheet set
  names its level (`01`, or the span `01–02`). A two-storey `stack` fixture proves it.
- **Depth schedules and annotation.** Window/glazing (W-701), finishes (F-601) and
  equipment (E-801) schedules join the door schedule, each reconciling one row per element
  family; every drawing sheet carries a storey key plan, and a reissued sheet carries a
  revision cloud.
- **Run analysis.** `server/lib/runs.js` stores a light element snapshot per run and diffs
  two runs into added/removed/moved elements and resolved/opened clashes; the comparison
  dashboard renders the diff with a before/after clash plate.

### Changed

- Walkthrough captions are derived, not listed. A fixture's dwell count can change without
  stranding a line.
- The audio codec is μ-law G.711 at 8 kHz, 4.6:1 against the previous PCM.
- The issue set is ten sheets (three more schedules), not seven.

### Fixed

- `learn.html` carries all nineteen syllabus lessons instead of seven, and `syllabus.html`
  links each one to its anchor.

### Limits

In README order. Struck where this release lifts the boundary.

1. ~~**Scope is a stack of rectilinear storeys.**~~ — lifted here; the plate stacks storeys (B-19 multi-storey levels).
2. **The bill is measured, not tendered.** — unchanged.
3. **Clash detection is axis-aligned.** — unchanged.
4. **Enrolment and run history are in-memory / on-disk, not a database.** — unchanged.
5. **The planner is deterministic by default.** — unchanged.
6. ~~**DXF import reads `ENTITIES` and `BLOCKS`.**~~ — closed here; blocks explode through an affine matrix (B-11).
7. ~~**The offline voice is telephone-grade.**~~ — lifted here; μ-law at 8 kHz with a formant synthesiser (B-25 audio).

## [1.0.0] - 2026-12-26

Tagged `v1.0.0`.

First release. A plan goes in; six agents build architecture, structure and
services on one model, clash them, resolve what they can, and document the
result — seven sheets and a measured bill come out, nothing traced by hand.
Gated by `npm test` → 234 pass / 0 fail and `npm run compare` within baseline.

### Content — the catalogue promise, visible (C-01…C-08)

- The masterclass page carries the offer's exact copy: hero, "Selling fast" /
  "Last 3 Seats left", the verbatim H1, the eight "What you'll learn" outcomes,
  the six "What's included" cards, the announcement post (six sub-agents, 110+
  elements, disclaimer, hashtags) and the instructor card.
- The syllabus states **5 modules · 19 lessons** with the ad's 4/4/4/4/3 item
  counts; the lessons page gates the paid set behind a preview/locked state that
  unlocks against a real enrolment reference.
- A real **C-001 "Level 01 — Coordination Plan"** sheet, an agent-activity strip,
  a run timer and a live element count; the five **Workflow Example #1–#5** pages.

### Engine (B-01…B-25, all closed)

- **Detection and resolution.** Clash detection is bucketed by discipline family
  under a gated candidate budget (B-01); reroutes re-check every neighbour at
  zero tolerance (B-02); per-pair and per-element move caps (B-03); a
  validate-then-commit revert ledger whose books always balance (B-04); the
  exception list is rebuilt from the surviving clashes (B-05); void is a plan
  property with room overrides (B-06).
- **Correctness and fidelity.** Doors rate off the stricter of both rooms (B-08);
  furniture keeps every door swing clear (B-07); services are polylines with
  priced bends (B-09); the shrink rung refuses a cut past the duct velocity limit
  (B-10); walkthroughs use per-program eye height, dwells and corner easing
  (B-13); runs are seeded from the plate and byte-identical across repeats (B-14).
- **Import.** DXF blocks are exploded through an affine matrix and splines
  approximated to a chord tolerance (B-11); a DWG sidecar feeds the same intake
  contract (B-12).
- **Cost and sheets.** Every BOQ line splits into material / labour / plant with
  preliminaries as their own line (B-15); CSV and XLSX downloads (B-16); the
  issue set prints to one PDF page per sheet number (B-17); sheets carry
  revisions and keep superseded copies (B-18).
- **Platform.** Runs get an id and replay (B-19); the SSE stream heartbeats and
  resumes on `Last-Event-ID` (B-21); the baseline only moves on `main` (B-22);
  the compute routes are gated by a signed session cookie and a per-session rate
  limit (B-20); the viewer orbits on the keyboard and honours
  `prefers-reduced-motion` (B-23); sheets print in the chosen locale (B-24); a
  third stress plate converges all three disciplines on one throat (B-25).

### Hardening

- A 300-document intake fuzz that requires a clear domain error, never a raw
  property-access crash; a stated detection budget on the real mall plate; a
  three-run byte-identity determinism guard; CI over Node 20 and 22.

### Limits

The seven boundaries this release ships with, in README order.

1. **Scope is a stack of rectilinear storeys.** — one plate, one storey at this release.
2. **The bill is measured, not tendered.** — quantities from geometry, rates from the brief.
3. **Clash detection is axis-aligned.** — boxes and swept polylines, no solid-BREP.
4. **Enrolment and run history are in-memory / on-disk, not a database.** — both reset with the process.
5. **The planner is deterministic by default.** — reproducible on purpose, not model-driven.
6. **DXF import reads `ENTITIES` and `BLOCKS`.** — `ENTITIES` only at this release; `BLOCKS` is not exploded.
7. **The offline voice is telephone-grade.** — no audio at all yet.
