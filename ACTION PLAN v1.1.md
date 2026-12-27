# AEC Forge (`3d-arch-model`) — v1.1 Completion Action Plan

> **Historical.** Superseded by [`ACTION PLAN.md`](ACTION PLAN.md), the single
> source of truth. Kept for the record: the v1.1 cycle shipped (tag `v1.1.0`).

**Baseline:** v1.0.0 (`6baef8a`), 238 tests green, `npm run compare` within baseline (tolerance 0).
**Plan date:** 2026-12-26 · **Node ≥ 20**

**Gate for every week (non-negotiable):** `npm test` green, plus `npm run compare` once the week touches
the engine, before the next week starts. A red gate stops the line. Failing test first.

This cycle answers two things at once:

1. `CODE JUNCTION/link.txt` — "complete with all lessons and walkthru with audio lessons as advertised in
   the link shared". The offer page promises 5 modules · 19 lessons; the app shipped six module pages and
   a resolver lesson. The fix is nineteen lesson scripts, each with rendered audio and a transcript, and a
   narrated walkthrough — specified patch-by-patch in `CODE JUNCTION/patch.txt` (P-01…P-22).
2. The four v1.1 themes chosen for this cycle: CAD round-trip + clash report, multi-storey levels, depth
   schedules & annotation, and run analysis & diffing.

---

## 1. What patch.txt asks for (transcribed, then adapted)

`patch.txt` is a guide, not a diff against this tree. Three of its assumptions are **wrong for this repo**
and are corrected here (the patches are applied *adapted*, not verbatim):

| patch.txt assumes | this repo actually has | adaptation |
| --- | --- | --- |
| `runPipeline()` returns the `done` payload with `done.walkthrough` | `runPipeline()` returns `model`; the walk comes from `buildPath(plan)` (`POST /walkthrough`) | render/read the walk from `buildPath`, not the run payload |
| `fixtures` is a plain object (`Object.keys(fixtures)`) | `server/lib/fixtures/index.js` exports `list()` / `get(name)`; plans are `demoPlan`/`clinicPlan`/`mallPlan` | the renderer iterates `list()` and builds with `get(name)` |
| `walk.dwells` is a list and `walk.durationS` is top-level | `buildPath` returns `manifest.dwells` as a **count**; no top-level `durationS` | add a real `dwells[]` (with `at`, `program`, `eyeMm`), `waypoints[]` and top-level `durationS`; keep `manifest.dwells` a count so Week-7 tests stand |
| `release.test.js` pins `1.0.0` | likewise | read the version from `package.json` and require the changelog to carry it |

The features the patches deliver:

| ID | Feature | Pure / testable core |
| --- | --- | --- |
| P-02 | Offline formant synthesis (`server/lib/speech.js`) | yes — deterministic samples |
| P-09 | G.711 μ-law codec (`server/lib/mulaw.js`) | yes — round-trip within its step |
| P-10/P-19 | WAV plumbing, render, chapters (`server/lib/audio.js`) | yes — WAV round-trip, measured chapter offsets |
| P-11 | Program-keyed captions (`server/lib/captions.js`) | yes — derived from the walk, no index coupling |
| P-12 | Per-fixture renderer (`scripts/render-audio.js`) + `audio/manifest.json` | via temp-dir exec |
| P-05/P-13 | 19 lesson scripts + walkthrough overrides (`skills/narration/`) | yes — sections parse |
| P-20/P-21 | Progress memory + keyboard (`public/audio-progress.js`, `audio-player.js`) | store + `keyAction`/`resumeDecision` |
| P-16 | Dwells carry their program (`server/lib/walkthrough.js`) | yes — `programAt` |
| P-17/P-18 | README + CHANGELOG + `1.1.0` | via `release.test.js` |

---

## 2. The v1.1 weeks

### Week 1 — Audio lessons and a narrated walkthrough (patch.txt P-01…P-22) — done
- **Ship:** nineteen lesson scripts under `skills/narration/lessons.md` (4/4/4/4/3, one per syllabus
  lesson), rendered to `audio/` by `scripts/render-audio.js` (offline μ-law by default, `--pcm` wideband,
  `--tts` a provider voice), with `audio/manifest.json` carrying per-lesson `seconds`, `bytes`, `sha256`
  and measured `chapters`.
- **Walkthrough:** `buildPath` gains a real `dwells[]` (each with `at`, `program`, `eyeMm`), `waypoints[]`
  and a top-level `durationS`; captions are generated from the walk's own dwells and programs
  (`captionsFor`) and overridable per program in `skills/narration/walkthrough.md`.
- **Learner layer:** `learn.html` carries all nineteen lessons, each with a player, a transcript and (once
  unlocked) its audio; `syllabus.html` links each lesson to its anchor. The player remembers position
  (`resumeDecision`), and the keyboard drives it (`keyAction`).
- **Files:** `server/lib/{speech,mulaw,audio,captions}.js`, `scripts/render-audio.js`,
  `public/{audio-player,audio-progress}.js`, `skills/narration/{lessons,walkthrough}.md`,
  `server/lib/walkthrough.js`, `public/{learn,syllabus}.html`, `server/index.js`, `package.json`,
  `CHANGELOG.md`, `README.md`, `docs/design/audio-lessons.md`, and the matching tests.
- **Gate:** every syllabus lesson has a script and an audio src; the WAV/μ-law round-trip and the caption
  sheet are asserted; chapters are measured, monotonic and inside the file; `npm test` green;
  `npm run compare` within baseline (audio touches no geometry; the dwell field is additive).

### Week 2 — CAD round-trip: DXF export + BCF-style clash report (theme 1) — done
- Export the sheet set back to DXF (a sibling of the existing DXF **import**), and emit a BCF-style clash
  report (topic per open exception) so coordination goes back into CAD/BIM tools.
- **Files (planned):** `server/lib/dxf-out.js`, `server/lib/bcf.js`, `server/index.js`
  (`/sheets.dxf`, `/clashes.bcf`), tests.
- **Gate:** a round-trip (import → export → re-import) preserves room outline area within tolerance; every
  open exception appears once in the BCF; `npm test` + `npm run compare` green.

### Week 3 — Multi-storey levels (theme 2) — done
- A plan becomes a stack of levels; sheets gain a level axis; the coordination plate and the walkthrough
  extend vertically. Lifts the stated "one plate, one storey" limit.
- **Files (planned):** `server/lib/model.js` (level on elements), `server/lib/plan.js` (levels intake),
  `server/lib/drawings.js`, `server/pipeline.js`, fixtures, tests.
- **Gate:** a two-level plate runs; clash detection is level-aware (no false pairs across a slab); the
  sheet set names its level; `npm test` + `npm run compare` green.

### Week 4 — Depth schedules & annotation (theme 3) — done
- Window schedule, finishes/material schedule, equipment schedule, revision clouds and a key plan,
  cross-referenced to A-101 as D-501 already is.
- **Files (planned):** `server/lib/drawings.js`, `server/lib/dims.js`, fixtures, tests.
- **Gate:** each new schedule reconciles its rows to the model (one row per element family); revision
  clouds sit on the sheets they revise; `npm test` + `npm run compare` green.

### Week 5 — Run analysis & diffing (theme 4) — done
- Run-to-run diffing and a before/after clash visualisation over the stored runs; a compare dashboard.
- **Files (planned):** `server/lib/runs.js`, `public/compare.html`, `public/app.js`, tests.
- **Gate:** diffing two runs reports added/removed/moved elements and resolved/opened clashes; the
  dashboard renders the diff; `npm test` + `npm run compare` green.

### Week 6 — Release 1.1.0 — done (tag `v1.1.0` pending)
- README (Audio lessons section + CLI round-trip), CHANGELOG `## [1.1.0]`, `package.json` → `1.1.0`,
  `release.test.js` reading the version dynamically, tag `v1.1.0`.
- **Gate:** `npm start` serves; `npm test` green; `npm run compare` within baseline.

---

## 3. Sequencing rules

- **One branch per week**, failing test first, gate before the next week.
- **Nothing is claimed that cannot be run.** Audio is rendered, not fetched; the walk is measured, not
  estimated.
- **Never** start a week on a red gate. A red gate is an incident, not a schedule slip.

## 4. Risks / assumptions

- The offline voice is telephone-grade (μ-law, 8 kHz) and obviously synthetic; the transcript stays the
  source and `--tts` is the way out. Stated in the README limits.
- `audio/` is generated by `npm run audio:render` and is not committed; the site degrades to the written
  transcript when the audio is absent.
- The nineteen lesson titles behind the ad's lock icons are not visible in the catalogue, so the syllabus
  lists **our** nineteen lessons under the catalogue's five module titles, and says so.

## 5. Definition of done

All nineteen syllabus lessons carry a script, a rendered audio track and a transcript; the walkthrough is
narrated from its own dwells; the four themes ship; a clean clone runs `npm install && npm test &&
npm start`, and the suite is deterministic and green.
