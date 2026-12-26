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

### Current state
- `npm test`: **295 pass / 0 fail**.
- Live routes verified: `/`, `/learn`, `/locales`, `/runs`, `/boq.csv`,
  `/boq.xlsx`, `/sheets.pdf`, `/sheets.dxf`, `/clashes.bcf`, `/run/:id`,
  `/certificate/:ref`, `/skills/:name`.
- Repo: `https://github.com/CRAJKUMARSINGH/3d-arch-model.git`, branch `main`.

### Standing orders (see README.md)
- Session log kept in `creat.md`, refreshed every 12 minutes.
- Folders are kept even when empty.
- `CODE JUNCTION/` transcripts and assets stay on disk (gitignored).
