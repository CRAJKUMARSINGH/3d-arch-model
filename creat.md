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
- **App tour — walkthroughs.** `public/walkthroughs.html` (`/walkthroughs`): a
  guided tour of the software itself, end to end. The page renders the real AEC
  Forge shell (index.html's markup) and imports the real `app.js`; a new
  `public/tour.js` walks nine steps — plan intake → six agents → run the
  coordination → clash detection → resolve → sheets → bill of quantities →
  walkthrough → plan in, model out. It drives the app by real clicks (presses
  `#run`, then `#play`) and follows the run's own stage events: `app.js` now
  re-emits each frame as a `aecforge:stage` CustomEvent (a watch-only hook that
  changes no app behaviour), so the tour narrates what the software is actually
  doing as it does it. A bottom tour bar shows step / title / dots / copy, a
  `.tour-hit` ring marks the region under discussion, and a gate overlay opens
  with `▶ Tour the app`; `⟲ Replay` reruns it.
- **Build of record — `weeks/`.** Added the `weeks/` tutorial series: `00-index.md`
  plus one file per week (`01-scaffold` … `15-release`), each carrying frontmatter
  (`week` / `branch` / `gate` / `depends`), an objective, the failing test that
  lands first, the files, the gate and the done-when. `weeks/00-index.md` is the
  order of record (week → branch → delivers → closes) and points at `ACTION
  PLAN.md` and `docs/backlog.md`. Weeks 11–15 (run store / replay / diff / compare
  gate, session guard, locale, audio, release) were authored to match the index;
  weeks 00–10 reproduce the spec verbatim. The mapping was then reconciled to the
  shipped backlog: `ACTION PLAN.md` gains a "Build of record — week to backlog"
  table, each of `weeks/01…15` carries a `closes:` line, and `test/backlog.test.js`
  holds the mapping honest — weeks 01–15 with no gap, every `B-01…B-25` claimed
  exactly once, and a gate plus a failing test before the code. The coverage test
  opened red (`undefined claimed by week 02-intake.md`); the loop destructured
  match index 1 from a group-less regex — fixed to `for (const [id] of …)` and the
  gate went green.

### Release guards & diff surfaces
- **Masterclass offer page measured** (`public/masterclass.html`). Under "The
  five workflows" the five rows carry `data-wf` and one small `.wf-move` table
  (`#wfMove`) reads each workflow's own plate — the last two stored runs via
  `/runs/diff` — so the offer backs its claim with the model's own movement. An
  empty store says "Run the pipeline to fill this in." and still links the run.
  `test/site.test.js`'s static-link loop now skips template-built hrefs
  (`/examples/${wf}.html`).
- **Release log** (`creat.md`). A `## Release log` section before Standing
  orders: one block per tag, filled at step 12 of `docs/release-checklist.md`
  and never before the tag exists, with a `v1.1.0` block and a template. "A
  block missing a signature is a tag made early" — the rule the block states.
- **Diff view repaired** (`public/compare.html`). Clashes without a stored `.at`
  were being dropped; `centreOf()` now falls back to the element's box, then the
  plate centre, so both before/after plates render. `clashKey` keys on ids
  (`serviceId|hostId`), the picker labels a run by plate/time/size, the chosen
  pair goes in the hash, a same-run guard is called out, and the tables state
  their empty case instead of collapsing.
- **Trend page shows movement** (`public/history.html`). Each plate section is
  addressable (`data-plate`) and gains a "what moved since the previous recorded
  run" block plus, where the run store holds two runs, the same element/clash
  tables the comparison page prints, ending in a link to `/compare-page#a=…&b=…`.
- **Examples index reports movement** (`public/examples/index.html`). Each
  workflow row carries `data-wf` and reads its own plate (`PLATES`), so the five
  tables differ; a plate with one run says so rather than rendering empty.
- **`/runs` enriched** (`server/index.js`): each stored run is listed with plate,
  time and size, and the fixture is stamped on save, so the pages group and label
  without a second fetch. `runs.list()` is untouched (its test pins the names).
- **Limits discipline.** CHANGELOG gains "The rule for Limits"; the 1.0.0 Limits
  block is the README's seven boundaries in order; 1.1.0 strikes three and names
  their lifters (`B-19`, `B-11`, `B-25`). `test/limits.test.js` and
  `scripts/release-check.js` hold the parity.
- **Release gate.** `.github/workflows/release.yml` (tag- or dispatch-only) runs
  the same `npm run release` a human runs, checks the tag against `package.json`,
  inspects `npm pack`, and smoke-tests a fresh clone over SSE; `compare.yml` gains
  a `limits and backlog parity` step on every pull request.
- **Sign-off gate & release notes.** `release.yml` now writes
  (`contents: write`) and chains two jobs after `gate`: `signoff` reads the
  `creat.md` block for the tag's version and fails if any record line is missing,
  if the second reader is still `pending` ("an early tag is recorded, not
  published"), or if `Signed:` names one party only; `publish` (tags only) builds
  the release body from that same block and `gh release create --notes-file`. The
  one-page job is `docs/second-reader.md`; `test/release-workflow.test.js` holds
  the chain (block gates publish, pending fails, every key required, notes from
  the log, template complete).
- New: `docs/release-checklist.md` (12 signed steps), `docs/second-reader.md`
  (the one-page read), `scripts/release-check.js` plus the `"release"` script,
  `.gitignore` gains `compare-history.json`, and six guards —
  `test/{compare-page,history-page,limits,examples-movement,masterclass-movement,release-workflow}.test.js`.
- Two spec defects reconciled to keep the gate green: `limits.test.js`'s entry
  regex used `$` under the `m` flag (so the lazy match stopped at each heading
  line) — rewritten to `(?:^|\n)## \[…` and re-run green; and `release-check.js`
  could not spawn `npm` on Windows — Node refuses a `.cmd` without a shell, so it
  now shells out on Windows only.
- **Tag guard.** `scripts/tag-check.js` is the one read that stands between a
  version and its tag: it refuses a version that disagrees with `package.json`, a
  `CHANGELOG` entry with no heading or a `Sign-off pending` marker, a `creat.md`
  block missing any of the seven record lines, and a block whose second reader is
  still `pending`. `scripts/tag.js` (`npm run tag <version>`) refuses a dirty
  tree, runs the check, then cuts an annotated tag; `.githooks/pre-push`
  (`npm run hooks:install`, once per clone) runs the same check on every new `v*`
  ref, so a hand-cut tag cannot leave the machine; and `release.yml`'s gate runs
  it first, so CI refuses an unsigned tag at the door.
  `docs/release-log-example.md` is the worked read that fails on a boundary
  struck for work that has not landed. `test/tag.test.js` holds the chain.
- **Live app audit.** A throwaway harness spawned the real server and walked every
  route, asset, skill, download, the SSE run, the enrol → certificate flow, the
  rate limiter and a 172-link crawl — 58/58 green, and three personas each
  consuming 90% of the surface met no dead end. No orphaned app data exists. Wired
  the dead `scripts/baseline-diff.js` as `npm run baseline:diff` (its own printed
  command never existed) and indexed the five unlinked design notes from the
  README. That diff surfaced one real gap: `compare.baseline.json` guards demo /
  clinic / mall but not `stack`, so `stack`'s exception budget is unenforced.

### Appearance — balloons & a wish message
- A finished run now earns a moment: `public/app.js` gains `celebrate(summary)`,
  called on the `done` frame, which rises fourteen CSS balloons over the plate
  and shows a "Wish granted" card stating the run's own numbers (elements,
  resolved/clashes, sheets, priced total). The overlay takes no pointer events,
  so it never blocks a click or the guided tour, closes on its button or after
  nine seconds, and honours `prefers-reduced-motion` by dropping the balloons.
  Styles live in `public/styles.css` (`.celebrate`, `@keyframes balloon-rise`).
- The certificate page (`public/certificate.html`) carries the same moment in
  its own light theme, fired from the reservation record the moment a seat is
  held (`Seat <ref> held for <name> · reserved <date>. Wish you a great build.`),
  with the overlay hidden from `@media print`. Both pages keep every internal
  link unchanged, so `test/site.test.js`'s route check still passes — 350/350.

### Standing orders — confirmed and mirrored
- Re-read the three standing orders against the tree this session. They stand
  word-for-word in [README.md](README.md) § Standing orders (session log every
  12 minutes → this file; folders never deleted, even when empty; `CODE
  JUNCTION/` and attached assets stay on disk, gitignored) and are mirrored at
  the foot of this file.
- Confirmed on disk with `Get-ChildItem -Force -Directory`: every root folder
  exists, including `CODE JUNCTION` (with the space), `audio`, `runs`, `weeks`,
  `docs` — nothing dropped for being empty. No test pins the wording, so the
  orders are prose the two files agree on, not a checked constant.

### Current state
- `npm test`: **350 pass / 0 fail** (344 + the six tag-guard tests added this
  cycle); `npm run compare` within baseline (tolerance 0) for demo / clinic /
  mall / stack. `npm run release` exits 0 (Limits parity ✓, suite ✓, compare ✓,
  pack contents ✓).
- `npm start` serves; run-diff verified live (identical runs diff to zero;
  `demo → clinic` = 317 added, 29 resolved, 4 opened).
- Live routes verified: `/`, `/learn`, `/locales`, `/runs`, `/runs/diff`,
  `/compare-page`, `/boq.csv`, `/boq.xlsx`, `/sheets.pdf`, `/sheets.dxf`,
  `/clashes.bcf`, `/run/:id`, `/certificate/:ref`, `/skills/:name`,
  `/walkthroughs`.
- App-tour browser test: `/walkthroughs` served 200 (gate + viewer + tour bar),
  `/fixtures` = demo/clinic/mall/stack, `/workflows` 200, `/audio/manifest.json`
  walkthroughs = demo/clinic/mall, `POST /walkthrough` → `durationS` 20 (demo),
  and the `/run` stream emits planner → 6 agents → clash → resolve → done
  (demo: 405 elements, 29 clashes, 17 open, 18 rooms). Tour drives real clicks
  and reads the `aecforge:stage` events. Opened the preview on `:3111` with no
  console errors.
- Repo: `https://github.com/CRAJKUMARSINGH/3d-arch-model.git`, branch `main`.
  `2e419be` (1.1.0) and `fbcf265` (standing orders + session log) are pushed to
  `origin/main` — branch up to date. Tag `v1.1.0` is local only (not yet pushed).

## Release log

One block per tag, filled at step 12 of `docs/release-checklist.md` and never
before the tag exists. The suite count, the compare result and the limits parity
are copied from the `npm run release` output verbatim; the two signatures are the
author's and the second reader's, from step 8.

A block missing a signature is a tag made early. Say so in the block rather than
backfilling a name.

### v1.1.0 — 2026-12-26

- Commit: `2e419be` · branch `main` · local tag, not pushed.
- Suite: **313 pass / 0 fail**.
- Compare: within baseline, tolerance 0, demo / clinic / mall / stack.
- Limits parity: 7 of 7, three struck with their lifter (storeys → multi-storey
  levels; `BLOCKS` → B-11; telephone voice → B-25 audio).
- Pack: `runs/`, `audio/`, `CODE JUNCTION/`, `compare-history.json` excluded.
- Fresh clone: `npm install && npm test && npm start`, Run and Walkthrough once.
- Signed: author — C.R.A. · second reader — **pending**.

> **Pending, and deliberately visible.** This tag was cut before step 8. The
> `signoff` job will fail on `v1.1.0` until a reader signs, which means the
> `publish` job cannot create the release notes — the tag exists locally and
> nothing is published.
>
> To close it: run step 8 against `2e419be` with `docs/second-reader.md` in hand,
> then replace the `Signed:` line with both initials. Do not strike this callout;
> it is the record that the tag came early.

### Template

```markdown
### v<version> — <date>

- Commit: `<sha>` · branch `<branch>` · tag `<local|pushed>`.
- Suite: **<n> pass / <n> fail**.
- Compare: <within baseline | breaches listed>.
- Limits parity: <n> of <n>, <n> struck with their lifter (<limit> → <B-id>).
- Pack: <exclusions confirmed>.
- Fresh clone: <install, test, start, Run, Walkthrough>.
- Signed: author — <initials> · second reader — <initials>.
```

### Standing orders (mirrored in README.md)
1. Session log kept here in `creat.md`, refreshed at least every 12 minutes.
2. Folders are kept — directories are never deleted, even when empty.
3. `CODE JUNCTION/` transcripts and attached assets stay on disk (gitignored).

### Gap-analysis cycle (P-23…P-29)
- **P-23** committed the offline audio set: `audio/` un-ignored, 19 lesson
  WAVs + 4 walkthrough tracks + hashed manifest (~2.5 MB) now ship in git.
- **P-24** every lesson article gained a "Try it" exercise (real endpoint or
  checkpoint) and a "Watch for" failure note.
- **P-25** verified already wired: per-fixture narration + captions in
  `app.js`, walkthrough tracks for demo/clinic/mall/stack.
- **P-26** enrolment store persists to `data/enrolments.json` (gitignored,
  `.gitkeep` kept); seats and certificate refs survive restarts.
- **P-27** Module 0 orientation card on `/learn` links the `/walkthroughs`
  app tour.
- **P-28** `stack` already guarded in `compare.baseline.json`.
- **P-29** README documents the `--tts --pcm` production-voice recipe and
  release-asset publishing.
- Lesson renumbering reconciled: syllabus anchors, `data-audio` slugs,
  `skills/narration/lessons.md` and the rendered manifest all agree on the
  01–06 module scheme; stale WAVs removed.
- `npm test`: **355 pass / 0 fail**.
