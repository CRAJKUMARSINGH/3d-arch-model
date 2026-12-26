# Changelog

All notable changes to AEC Forge. The engine backlog IDs (B-01…B-25) and the
catalogue items (C-01…C-08) are defined in [ACTION PLAN.md](ACTION PLAN.md) and
[docs/backlog.md](docs/backlog.md).

## [1.1.0] - 2026-12-26

Tagged `v1.1.0`.

Audio lessons and a narrated walkthrough. The nineteen syllabus lessons now exist as
scripts with rendered audio and a transcript beside every player, and each fixture's
walkthrough carries narration cued to its own waypoints.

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

### Changed

- Walkthrough captions are derived, not listed. A fixture's dwell count can change without
  stranding a line.
- The audio codec is μ-law G.711 at 8 kHz, 4.6:1 against the previous PCM.

### Fixed

- `learn.html` carries all nineteen syllabus lessons instead of seven, and `syllabus.html`
  links each one to its anchor.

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

One plate / one storey; a measured bill, not a tender; axis-aligned clash
detection; in-memory enrolment; a deterministic planner by default. See
[README.md](README.md#limits).
