# AEC Forge (`3d-arch-model`) — 15-Week Completion Action Plan

**Catalogue (source of truth):** `CODE JUNCTION/WhatsApp Unknown 2026-12-25 at 11.35.49 AM`
(the LinkedIn masterclass offer: *"Master Claude Code and Codex in 3 hours for Architecture and ID"*
— Naman Mehta / IntelliBuild Group, $120, six agents, "entire mall fit-out in 30 minutes"), backed by the
build specs `CODE JUNCTION/weekly plan.txt` and `CODE JUNCTION/Claude Architect.txt`.

**Repo:** `E:\Rajkumar\3d-arch-model`  ·  **Plan date:** 2026-12-26  ·  **Node ≥ 20**

**Gate for every week (non-negotiable):** `npm test && npm run compare` is green before the next week starts.
A red gate stops the line. One branch per week, failing test first.

---

## Progress ledger

| Week | Deliverable | Status |
| --- | --- | --- |
| 1 | Catalogue content parity — masterclass blocks + `/syllabus` | ✅ done — `test/site.test.js` (6) |
| 2 | Workflow Example demos #1–#2 (live, over SSE) | ✅ done — `public/examples/1-…`,`2-…`, `test/examples.test.js` |
| 3 | Workflow Example demos #3–#5 + extras | ✅ done — `public/examples/3-…`…`5-…` |
| 4 | Learner layer — enrolment, certificate, portable progress | ✅ done — `server/lib/enrol.js`, `public/certificate.html`, `test/enrol.test.js` |
| 5 | Resolver correctness — B-04 rollback (P0) | ✅ done — ledger + `done.reverted`, `test/resolve.test.js` (20) |
| 6–13 | Backlog weeks (see §2) | ⬜ pending |
| 14–15 | Hardening + `v1.0.0` release | ⬜ pending |

**Gate status:** `npm test` → **140 pass / 0 fail** (2026-12-26). Live smoke: `/examples/{1..5}`,
`/certificate`, `/seats` all 200; cold `/run` (fixture `demo`) → 406 elements · 29 clashes · 12 resolved ·
17 open · 6 sheets · BOQ 233,641.51.

**Coordination note:** Weeks 1–4 were built across two concurrent agents on the same tree (this session and
a parallel writer). `masterclass.html` now carries *both* the catalogue blocks (Week 1) and the enrolment
form (Week 4); the earlier overwrite risk is resolved and the union is green.

---

## 0. Audit — what already ships (evidence, not opinion)

The engineering core is **complete and green**: `npm test` → **121 pass / 0 fail** across 16 files; no
`TODO`/`FIXME`/stub markers anywhere in the source tree; every file is substantive.

| Area | Status | Evidence |
| --- | --- | --- |
| Six-agent pipeline (2 arch, 2 struct, 2 MEP) | ✅ shipped | [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js), [agents/](file:///e:/Rajkumar/3d-arch-model/server/agents) |
| Indexed clash detection + iterative resolver | ✅ shipped | [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js) |
| Six sheets (A-101, A-102, S-201, M-301, D-501, Q-401) | ✅ shipped | [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js) |
| BOQ takeoff, interiors, walkthrough, fixtures (demo/mall/clinic/crowded) | ✅ shipped | [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js), [fixtures/](file:///e:/Rajkumar/3d-arch-model/server/lib/fixtures) |
| App UI, 3D viewer + camera path, lessons, masterclass, compare/history dashboards | ✅ shipped | [public/](file:///e:/Rajkumar/3d-arch-model/public) |
| Five workflows + six skills | ✅ shipped | [workflows.js](file:///e:/Rajkumar/3d-arch-model/server/lib/workflows.js), [skills/](file:///e:/Rajkumar/3d-arch-model/skills) |
| Regression thresholds + CI compare | ✅ shipped | [thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js), [.github/workflows/compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml) |

**Verdict:** the *engine* is not the gap. The gaps are (a) **catalogue content parity** — the course/offer
pages and per-workflow demonstrations the ad promises are only partially present, and (b) the **documented
post-gate backlog** in [backlog.md](file:///e:/Rajkumar/3d-arch-model/docs/backlog.md). This plan closes both
in 15 weeks.

---

## 1. Gap register

> **Status update (this pass):** catalogue parity is now closed end to end. G-01/G-02 ship in
> `public/masterclass.html` and `public/syllabus.html`; G-03 ships as five live demo pages under
> `public/examples/` with cold-load assertions in `test/examples.test.js`; G-04's extras bundle is
> presented on the masterclass page with working skill downloads; G-05/G-06 ship as the three-seat
> enrolment store (`server/lib/enrol.js`, `POST /enrol`, `GET /seats`) plus the server-rendered
> certificate (`server/lib/certificate.js`, `/certificate/:ref`, `public/certificate.html`); G-07 ships
> as JSON export/import of lesson progress on `/learn`. The walkthrough builder now spans a lone
> corridor when a plate has only one circulation room, so the camera path exists for every fixture.

### A. Catalogue content parity (what the ad promises vs. what exists)

| ID | Gap | Catalogue source | Week |
| --- | --- | --- | --- |
| G-01 | `masterclass.html` is a slim approximation — missing "What you'll learn", the 5-module **Course Syllabus**, "You'll also get" extras, instructor/testimonial block | ad cards | 1 |
| G-02 | No dedicated **syllabus** page/route | "Course Syllabus 1–5" | 1 |
| G-03 | No **Workflow Example #1–#5** demonstration pages (the ad's centrepiece) | Workflow Example #1–#5 | 2–3 |
| G-04 | Extras bundle (6 ready-made skills + 15× image/video generation tools + updated AI skills + expo/writing skills) not presented | "You'll also get" | 3 |
| G-05 | No enrolment capture / seat counter (external `Register` link only) | "Last 3 seats left", "Register" | 4 |
| G-06 | No certificate artefact | "Certification" | 4 |
| G-07 | Learner progress only in `localStorage`, not portable | "Session recording", lessons | 4 |

### B. Engine backlog (from `docs/backlog.md`)

| ID | Item | Class | Week |
| --- | --- | --- | --- |
| B-04 | Rollback of out-of-order moves (P0, design note exists) | correctness | 5 |
| B-01 | Bucket `detect()` by discipline pair | perf | 6 |
| B-08 | Door rating ignores compartment lines | correctness | 6 |
| B-07 | Furniture ignores door swings | correctness | 6 |
| B-14 | Agents unseeded → counts drift | determinism | 7 |
| B-10 | Duct shrink has no velocity check | fidelity | 7 |
| B-13 | Walkthrough linear easing, fixed eye height | fidelity | 7 |
| B-09 | Rerouted services are translated boxes (no bends/fittings) | fidelity | 8 |
| B-11 | DXF importer drops bulges/splines/blocks | fidelity | 9 |
| B-12 | No DWG input | fidelity | 9 |
| B-15 | BOQ has no labour/plant/preliminaries split | output | 10 |
| B-16 | No CSV/XLSX export | output | 10 |
| B-17 | Sheets are SVG only (issue sets are PDF) | output | 11 |
| B-18 | No sheet revision / issue date | output | 11 |
| B-19 | Runs are ephemeral (no id/replay) | platform | 12 |
| B-21 | SSE has no heartbeat | platform | 12 |
| B-22 | Baseline is a committed shared file | platform | 12 |
| B-20 | No auth on `/run` | platform | 13 |
| B-23 | Viewer has no keyboard / reduced-motion path | platform | 13 |
| B-24 | Sheets are English-only | platform | 13 |
| B-25 | Crowded fixture | — | ✅ already shipped ([test/crowded.test.js](file:///e:/Rajkumar/3d-arch-model/test/crowded.test.js)) |

*(B-02, B-03, B-05, B-06 are already closed — see `backlog.md` → Closed.)*

---

## 2. The 15 weeks

> Weeks 1–4 close catalogue **content** parity (the visible promise). Weeks 5–13 clear the **backlog**.
> Weeks 14–15 harden and release.

### Week 1 — Catalogue content parity
- **Deliverables:** rebuild `masterclass.html` to carry every ad block — "What you'll learn" (7 items),
  "What's included" (6 cards), "5 Practical AI Workflows for Architecture" stat strip (3+ hours saved,
  2 core scripts, English), price/seat block, instructor bio. Add `public/syllabus.html` with the 5-module
  Course Syllabus; add `GET /syllabus` + `GET /syllabus.md` route in [index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js).
- **Files:** [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html), new `public/syllabus.html`, [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html) (nav links).
- **Gate:** page routes return 200; every internal link resolves; `npm test` green. Add a route smoke test.

### Week 2 — Workflow Example demos, part 1
- **Deliverables:** `public/examples/1-massing.html` and `.../2-documentation.html` — live, in-browser
  demonstrations of workflows 1–2 that run the real pipeline against a fixture and show the massing + the
  six sheets, with the "why it works" notes.
- **Files:** `public/examples/*`, an `examples` index strip on the home page, [public/app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js) wiring.
- **Gate:** each example produces non-empty output from a cold load; screenshot-free DOM assertions in a new `test/examples.test.js`.

### Week 3 — Workflow Example demos, part 2 + extras
- **Deliverables:** `.../3-interiors.html`, `.../4-walkthrough.html`, `.../5-boq.html`; an "Extras / You'll also get"
  section (skills bundle list, generation-tool list) with download links to `/skills/:name` and `Q-401` export.
- **Files:** `public/examples/*`, [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html).
- **Gate:** all five examples reachable from the ad flow; extras links resolve; suite green.

### Week 4 — Learner layer
- **Deliverables:** enrolment capture on the masterclass page (name+email → `POST /enrol`, in-memory + seat
  counter), a printable certificate page (`/certificate`) generated from the learner record, and portable
  lesson progress (export/import JSON, no longer `localStorage`-only).
- **Files:** new `public/certificate.html`, `server/index.js` (`/enrol`, `/certificate`), [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html).
- **Gate:** `test/enrol.test.js` covers validation, seat cap and certificate render; suite green.

### Week 5 — Resolver correctness (P0)
- **Deliverables:** implement **B-04** rollback of out-of-order moves per [B-04-rollback.md](file:///e:/Rajkumar/3d-arch-model/docs/design/B-04-rollback.md);
  guarantee `resolved + open + reverted === clashes` on every fixture and prove oscillation terminates.
- **Files:** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js), [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js).
- **Gate:** `npm test -- test/resolve.test.js` + `npm run compare`; accounting identity asserted on all four fixtures.
- **Shipped:** validate-then-commit revert ledger in [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js)
  (each accepted action stores `before`/`after`; every pass re-runs `blocked()` over the ledger and reverts invalid
  moves newest-first, capped at 4/pass, with a service-box state hash to break oscillation); `done` gains `reverted`
  and `resolved` is net of it, so `resolved + open + reverted === clashes`; `npm run compare` within baseline.
  Note: `reverted` is 0 on every current fixture — the ladder only ever commits boxes clear at tolerance 0, so
  no prior clearance is invalidated today. The ledger is the structural guarantee for when hosts/routing move (B-09).

### Week 6 — Detection + rating correctness
- **Deliverables:** **B-01** bucket `detect()` by discipline pair (log candidate count in `grid.stats`,
  assert under a ceiling); **B-08** door rating takes the higher of both rooms' programs; **B-07** furniture
  respects door swings (clearance kit against door arcs).
- **Files:** [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js), [index.js](file:///e:/Rajkumar/3d-arch-model/server/lib/index.js), [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js), [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js), tests.
- **Gate:** `clash.test.js` candidate ceiling; `interiors.test.js` clearance for every room with a door; suite green.

### Week 7 — Determinism + fidelity
- **Deliverables:** **B-14** seed in the brief, echoed in `done`, two runs byte-identical; **B-10** velocity on
  the rate card rejects over-limit duct shrinks; **B-13** per-program eye height + dwell and ease in/out on corners.
- **Files:** [planner.js](file:///e:/Rajkumar/3d-arch-model/server/agents/planner.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [walkthrough.js](file:///e:/Rajkumar/3d-arch-model/server/lib/walkthrough.js), [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js).
- **Gate:** a two-run determinism test; velocity rejection test; suite green.

### Week 8 — Services as polylines + fittings
- **Deliverables:** **B-09** polyline route per service with priced bends; takeoff stops over-running; drawings
  stop lying about reroutes.
- **Files:** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), tests.
- **Gate:** bend count and fitting lines asserted; `npm run compare` within baseline.

### Week 9 — Import fidelity
- **Deliverables:** **B-11** bulge→arc, block explode, spline approximation to tolerance; **B-12** ODA/LibreDWG
  sidecar with the same `parsePlan` contract.
- **Files:** [geom.js](file:///e:/Rajkumar/3d-arch-model/server/lib/geom.js), [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js), new `scripts/dwg2dxf.*`, tests.
- **Gate:** curved-shopfront fixture round-trips through `parsePlan`; suite green.

### Week 10 — Cost output
- **Deliverables:** **B-15** labour / plant / preliminaries split (three columns per row, preliminaries as a
  percentage line); **B-16** `GET /boq.csv` and `/boq.xlsx` on the done payload.
- **Files:** [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), tests.
- **Gate:** CSV/XLSX parsed back and reconciled to the model total; suite green.

### Week 11 — Sheet output
- **Deliverables:** **B-17** `/sheets.pdf` headless print pass, one PDF per sheet number; **B-18** revision
  block with `rev` on `done`, superseded copies kept.
- **Files:** new `scripts/sheets-pdf.js`, [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), tests.
- **Gate:** PDF page count + text golden-file test; revision round-trip test; suite green.

### Week 12 — Run persistence + streaming
- **Deliverables:** **B-19** run id, `runs/` on disk, `GET /run/:id` replay; **B-21** 15 s SSE heartbeat +
  client reconnect with `Last-Event-ID`; **B-22** baseline per branch, merged on main only.
- **Files:** [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [sse.js](file:///e:/Rajkumar/3d-arch-model/server/sse.js), [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js), CI.
- **Gate:** replay returns the stored run; heartbeat frame present in a long idle stream; suite green.

### Week 13 — Platform hardening
- **Deliverables:** **B-20** signed-cookie auth + per-session rate limit on `/run`; **B-23** orbit keyboard keys
  and `prefers-reduced-motion` disabling the camera path; **B-24** locale bundle for title block/notes.
- **Files:** [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), tests.
- **Gate:** auth + rate-limit tests; reduced-motion branch asserted; suite green.

### Week 14 — Hardening + scale
- **Deliverables:** fuzz the resolver and intake; mall-scale performance budget asserted in `grid.stats`;
  CI matrix on Node 20/22; flaky-test purge (deterministic suite, per the "rocket-grade" bar).
- **Files:** tests + `.github/workflows/compare.yml`.
- **Gate:** 3× consecutive green runs locally and in CI; no test over its time budget.

### Week 15 — Release
- **Deliverables:** README rewrite (run, sheets, workflows, skills, limits), version bump to `1.0.0`,
  CHANGELOG, annotated git tag `v1.0.0`, publish the catalogue-parity site.
- **Files:** [README.md](file:///e:/Rajkumar/3d-arch-model/README.md), [package.json](file:///e:/Rajkumar/3d-arch-model/package.json), new `CHANGELOG.md`.
- **Gate:** clean clone → `npm install && npm test && npm start` works; tag pushed; `v1.0.0` claimed.

---

## 3. Sequencing rules

- **Content before platform.** Weeks 1–4 make the catalogue promise visible; they do not touch the engine and
  cannot regress the 121 green tests.
- **P0 before demo.** B-04 (Week 5) blocks any claim the pipeline output is trustworthy — it is the first
  engine week for that reason.
- **One branch per week**, failing test first, gate is `npm test && npm run compare` (except Weeks 1–4, where
  the gate is `npm test` plus the new page smoke tests).
- **Never** start a week on a red gate. A red gate is an incident, not a schedule slip.

## 4. Risks / assumptions

- The catalogue's *session recording* and *live certification* are delivery-side, not code-side; this plan
  codes everything that can be coded (site, certificate artefact, enrolment) and leaves the live session to ops.
- The ad's `Register` links (`lnkd.in/...`) are kept as-is; no payment integration is in scope.
- Assumes Node ≥ 20 and no API key (deterministic planner fallback), consistent with the current design.

## 5. Definition of done

The catalogue is satisfied when: a clean clone runs `npm install && npm test && npm start`; the masterclass
page carries every ad block; all five workflow examples are demonstrable in-browser; the six sheets export as
PDF/CSV/XLSX with revisions; the resolver's accounting identity holds on every fixture; and the suite is
deterministic and green in CI.
