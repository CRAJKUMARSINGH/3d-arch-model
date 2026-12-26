# Session log — creat.md

Standing order: this file is the running log of the working session. It is
refreshed at least every 12 minutes and summarised in `README.md`.

## 2026-12-26 — session

### Reconstruction & QA (earlier)
- Rebuilt the AEC Forge app from the `CODE JUNCTION/` transcripts: server
  (pipeline, six agents, clash detection, iterative resolver), public UI
  (app, learn, masterclass, syllabus, certificate, compare, history,
  examples), tests, skills, docs.
- Fixed DXF ring closing (`unclose` before RDP) and `insetSafe` inverted
  offsets — 121 tests green at the time.
- Unified navigation across every page; `/compare-page` and `/history` no
  longer orphaned. 148 tests green.

### Catalogue parity & action plan
- Wrote `ACTION PLAN.md` (15-week plan over `docs/backlog.md` B-01…B-25).
- Added enrolment seats, certificate chain, five workflow example pages,
  syllabus page. 143→155 tests green.

### Narration
- Added Listen buttons (Web Speech API) to all six lesson modules and the
  four resolver scenes; later extended with printed narration blocks whose
  text must match `skills/narration/<module>.md` verbatim (parity test).

### Weeks 4–8 (P1 fidelity)
- **B-14** deterministic runs: per-agent element id counters reset each run,
  plan-derived `seed` in the brief echoed on `done`, elements sorted after
  merge — two runs byte-identical.
- **B-10** duct velocity: MEP agent stamps `meta.flow`, rate card caps duct
  velocity at 6 m/s, shrink rung refuses over-limit section cuts.
- **B-13** walkthrough: per-program eye height (1650 circulation / 1780
  atrium), dwell at interior waypoints, corner-eased timing.
- **B-09** polyline services: `server/lib/route.js` centreline routes with
  bends priced as fittings (`duct-bend`, `pipe-bend`, `conduit-bend`).

### Weeks 9–13 (fidelity, output, platform)
- **B-11** DXF: bulge→arc, B-spline sampling to chord tolerance, INSERT
  block explode with affine transforms.
- **B-12** DWG: `scripts/dwg2dxf.js` sidecar (LibreDWG/ODA), `dwgToPlan`
  keeps the `parsePlan` contract.
- **B-15/B-16** BOQ: material/labour/plant split per row, preliminaries
  percentage line, `toCsv`/`toXlsx` exports.
- **B-17/B-18** sheets: `/sheets.pdf` headless issue set, revision blocks,
  `rev` on `done`.
- **B-19/B-21/B-22** platform: run ids + `runs/` + `/run/:id` replay, SSE
  heartbeat + `Last-Event-ID`, baseline gated to main in CI.
- **B-20/B-23/B-24** hardening: signed session cookie + rate limit on
  compute routes, viewer keyboard orbit + `prefers-reduced-motion`, locale
  bundles (`/locales`, `?lang=`).

### v1.1 cycle (Weeks 1–6)
- **Week 1 — audio lessons & narrated walkthrough.** 19 lesson scripts
  (`skills/narration/lessons.md`), `scripts/render-audio.js` (offline μ-law,
  `--pcm`, `--tts`), `audio/manifest.json` with measured chapters, cued
  captions from the walk's own dwells (`server/lib/{speech,mulaw,audio,captions}.js`,
  `public/{audio-player,audio-progress}.js`).
- **Week 2 — CAD round-trip.** `GET /sheets.dxf` (inverse of DXF import) and
  `GET /clashes.bcf` (BCF-style report of open exceptions).
- **Week 3 — multi-storey levels.** A plan is a stack of storeys; level-aware
  clash and walk; `stack` two-storey fixture; level-named sheets.
- **Week 4 — depth schedules & annotation.** W-701/F-601/E-801 schedules join
  D-501; storey key plan on every drawing sheet; revision clouds on reissued
  sheets; issue set now ten sheets.
- **Week 5 — run analysis & diffing.** `runs.js` keeps a light element snapshot
  and `diff()`s two runs (added/removed/moved elements, resolved/opened
  clashes); `GET /runs/diff`; the comparison dashboard renders the diff.
- **Week 6 — release 1.1.0.** README + CHANGELOG cut to 1.1.0; committed
  `2e419be` and tagged `v1.1.0` (local, `main`).

### Current state
- `npm test`: **313 pass / 0 fail**; `npm run compare` within baseline
  (tolerance 0) for demo / clinic / mall / stack.
- `npm start` serves; run-diff verified live (identical runs diff to zero;
  `demo → clinic` = 317 added, 29 resolved, 4 opened).
- Live routes verified: `/`, `/learn`, `/locales`, `/runs`, `/runs/diff`,
  `/compare-page`, `/boq.csv`, `/boq.xlsx`, `/sheets.pdf`, `/sheets.dxf`,
  `/clashes.bcf`, `/run/:id`, `/certificate/:ref`, `/skills/:name`.
- Repo: `https://github.com/CRAJKUMARSINGH/3d-arch-model.git`, branch `main`,
  one commit ahead of `origin/main` (not pushed).

### Standing orders (mirrored in README.md)
1. Session log kept here in `creat.md`, refreshed at least every 12 minutes.
2. Folders are kept — directories are never deleted, even when empty.
3. `CODE JUNCTION/` transcripts and attached assets stay on disk (gitignored).
