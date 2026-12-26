# AEC Forge (`3d-arch-model`) — 15-Week Completion Action Plan

**Catalogue (source of truth):** `CODE JUNCTION/WhatsApp Unknown 2026-12-25 at 11.35.49 AM/`
— the LinkedIn offer *"Master Claude Code and Codex in just 3 hours for Architecture and ID"*
(Naman Mehta, Founder, IntelliBuild Group — $120, was $500, "Last 3 seats left", "Selling fast").
Thirteen screenshots read on 2026-12-26; the inventory in §1 is transcribed from them, not paraphrased.
Supporting build notes: `CODE JUNCTION/weekly plan.txt`. (`CODE JUNCTION/Claude Architect.txt` is an
unrelated earlier "app-drafter" sketch and is **not** catalogue.)

**Repo:** `E:\Rajkumar\3d-arch-model` · **Plan date:** 2026-12-26 · **Node ≥ 20**

**Gate for every week (non-negotiable):** `npm test` green (plus `npm run compare` once the week touches
the engine) before the next week starts. A red gate stops the line. Failing test first.

---

## 0. Shipped baseline (evidence, not opinion)

The engine and the learner layer are real and green: `npm test` → **156 pass / 0 fail** across 17 files.

| Ship | Evidence |
| --- | --- |
| Six-agent pipeline (2 arch, 2 struct, 2 MEP) | [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js), [agents/](file:///e:/Rajkumar/3d-arch-model/server/agents) |
| Indexed clash detection + ladder resolver + revert ledger (B-04) | [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js) |
| Six sheets A-101…Q-401, dimensions, tags | [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js) |
| BOQ takeoff, interiors, walkthrough, 4 fixtures | [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js), [fixtures/](file:///e:/Rajkumar/3d-arch-model/server/lib/fixtures) |
| Enrolment (3 seats), certificate, portable lesson progress | [enrol.js](file:///e:/Rajkumar/3d-arch-model/server/lib/enrol.js), [certificate.html](file:///e:/Rajkumar/3d-arch-model/public/certificate.html) |
| Lessons with written narration + scripts | [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html), `skills/narration/` |
| First-pass catalogue pages | [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html), [syllabus.html](file:///e:/Rajkumar/3d-arch-model/public/syllabus.html) |
| Five live workflow example pages | `public/examples/1…5`, [test/examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js) |
| Thresholds + CI compare | [thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js), [compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml) |

**Verdict:** the engine is not the gap. The gap is that the **visible content does not yet match the
catalogue**: the offer's exact copy, the 5-module · 19-lesson syllabus, the "Workflow Example #1–#5"
strip, the announcement block, and the coordination-plan artefact the ad centres on. §2 registers every
one of them. Weeks 1–4 close content; Weeks 5–13 clear the engine backlog; Weeks 14–15 harden and release.

---

## 1. Catalogue inventory (C-items — the promise, transcribed)

| ID | Item | Catalogue text |
| --- | --- | --- |
| C-01 | Hero | "Master Claude Code and Codex **in just 3 hours** for Architecture and ID"; red "Selling fast"; H1 "Master Claude Code and ChatGPT Codex just 3 hours for Architecture and ID"; "by Naman Mehta"; subtitle "5 Practical AI Workflows for Architecture \| **100+ Hours Saved** \| **5x Cost Savings** \| English"; Register; `$120` `$500`; "Last 3 Seats left"; Learn more |
| C-02 | What you'll learn (8) | Build Claude Code/ Codex Workflows · Generate Editable 3D Models · Automate Drawing Documentation · Accelerate Project Deliverables · Build AEC AI Workflows · Streamline Interior Design · Simplify BOQ And Projects · Certification (each with a sub-line) |
| C-03 | Course syllabus | "**5 modules · 19 lessons**", locked items: 1 Claude Code/ Codex Foundations for AEC Workflows (4) · 2 From Brief to Editable 3D Model (4) · 3 Drawing Documentation and Interior Design Automation (4) · 4 Walkthroughs, BOQs, and Project Automation (4) · 5 Interior Design & Space Planning Automation (3) |
| C-04 | Workflow Example #1–#5 | Five demonstration videos: #1 AI visualisation from images; #2 CAD → BIM model; #3 interior archviz walkthrough; #4 "PSD file created using Claude Code … under 20 minutes"; #5 "Video output using Claude Code + xfigura — can create an entire 3D" |
| C-05 | What's included (6) | Live 3-Hour Masterclass · Five Practical Workflows · Reusable Resources · Session Recording · Certification · 5+ ready-made skills for Claude Code and Codex |
| C-06 | Instructor | Photo; "Naman Mehta"; "Founder, IntelliBuild Group \| Bespo…"; "Book an appointment"; socials LinkedIn · Instagram · Youtube · Twitter · Custom; tagline "Transforming AEC Industry with BIM, Generative Design & AI" |
| C-07 | Announcement post | "2D Architecture Plan → Claude Fable 5.2 → Six AI Agents → Entire Mall Fit-out completion in just 30 minutes → **1000+ hours saved**"; 3-hour workshop + `https://lnkd.in/g_KaeQYx`; "No manual drafting bottlenecks. No cross-discipline clashes."; 6 sub-agents — 2 MEP (routing services & utilities), 2 structural (load-bearing elements & framing), 2 architecture (spatial layout, partitions & interior elements); "resolving spatial conflicts automatically as they generated the **110+ elements**"; "usually takes days … happened in half an hour"; disclaimer "this is a visual representation … the execution and the output are exactly the same"; hashtags `#AEC #AIinConstruction #InteriorFitOut #ComputationalDesign #BIM #Architecture #MEP #AIWorkflows` |
| C-08 | Showcase artefact | "**LEVEL 01 – COORDINATION PLAN**" sheet, `00:17` run timer, scrolling agent-activity strip (2D-3D · Architecture Agent · Structure Agent · Dubai …), 110+ elements |

---

## 2. Gap register

### A. Catalogue content (G-items — measured 2026-12-26 against the shipped pages)

| ID | Gap (C-item) | Today's state | Week |
| --- | --- | --- | --- |
| G-01 | Hero copy C-01 | site: "in 3 hours", stats "3+ hours saved · 2 core scripts"; no "Selling fast", no "Learn more" | 1 |
| G-02 | Learn list C-02 | 7 paraphrased bullets, no sub-lines; missing **Simplify BOQ And Projects** and **Certification** | 1 |
| G-03 | Syllabus C-03 | 5 module cards with **no lesson inventory**, no "5 modules · 19 lessons", no item counts | 1 |
| G-04 | Included cards C-05 | 6 paraphrased cards; catalogue copy is specific and untruncated | 1 |
| G-05 | Instructor C-06 | 3 links, no "Book an appointment", no Twitter/Custom, tagline paraphrased ("… and agents") | 1 |
| G-06 | Announcement C-07 | the six-agent explainer is paraphrased in a card; the post, the 110+ figure, the disclaimer and the hashtags are absent | 1 |
| G-07 | Coordination plan C-08 | no such sheet, no agent-activity strip, no run timer, no live element count in the UI | 2 |
| G-08 | Example strip C-04 | 5 pages exist but are "five workflows", not "Workflow Example #1–#5" with the ad's artefacts | 3 |
| G-09 | Lesson gating C-03 | ad locks the 19 lessons; our lessons are open with no preview/locked state | 4 |
| G-10 | Element-count honesty | ad claims "110+ elements"; the mall fixture produces 406 → the page must state its own number per demo | 2 |

### B. Engine backlog (from [backlog.md](file:///e:/Rajkumar/3d-arch-model/docs/backlog.md))

| ID | Item | Class | Week |
| --- | --- | --- | --- |
| B-01 | Bucket `detect()` by discipline pair (candidate ceiling) | perf | 6 |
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

*(B-02…B-06, B-04, B-25 closed — see `backlog.md` → Closed.)*

---

## 3. The 15 weeks

### Week 1 — Catalogue copy parity (content)
- **Deliverables:** `masterclass.html` carries the catalogue's exact words — hero + "Selling fast" +
  "100+ Hours Saved / 5x Cost Savings / English", the 8 "What you'll learn" bullets with sub-lines, the
  6 "What's included" cards in catalogue copy, the announcement block (post, six sub-agents, 110+ elements,
  disclaimer, hashtags), the instructor card with "Book an appointment" and all five socials, and the price
  block with "Learn more". `syllabus.html` carries **5 modules · 19 lessons** with the 4/4/4/4/3 item counts
  and the 19 named lessons.
- **Files:** [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html), [syllabus.html](file:///e:/Rajkumar/3d-arch-model/public/syllabus.html), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** tests pin the catalogue strings verbatim; every internal link resolves; suite green.

### Week 2 — Coordination plan artefact (C-08, G-07)
- **Deliverables:** a real "LEVEL 01 — COORDINATION PLAN" sheet in the sheet set, an agent-activity strip
  fed by the SSE stage events, and a run timer showing elapsed seconds; the page states the element count
  the run actually produced (G-10) instead of echoing the ad's 110+.
- **Files:** [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js), [index.html](file:///e:/Rajkumar/3d-arch-model/public/index.html), tests.
- **Gate:** coordination sheet asserted in the sheet list; activity strip renders from a real run; suite green.

### Week 3 — Workflow Example #1–#5 strip (C-04, G-08)
- **Deliverables:** the five example pages are presented as the ad's "Workflow Example #1–#5" (AI viz,
  BIM model, interior, PSD/document sheet, video/3D export), each stating which catalogue example it
  answers and which real artefact proves it.
- **Files:** `public/examples/*`, [examples index](file:///e:/Rajkumar/3d-arch-model/public/examples/index.html), [examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js).
- **Gate:** every example names its catalogue example; DOM assertions for all five; suite green.

### Week 4 — Lesson gating + preview state (C-03, G-09)
- **Deliverables:** the 19 lessons render with the ad's locked/preview affordance; the free preview set is
  playable without enrolment; enrolled learners unlock the rest; progress exports still round-trip.
- **Files:** [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html), [enrol.js](file:///e:/Rajkumar/3d-arch-model/server/lib/enrol.js), tests.
- **Gate:** locked/preview state asserted; progress export/import unchanged; suite green.

### Week 5 — Resolver correctness hold (P0)
- **Deliverables:** keep `resolved + open + reverted === clashes` on all four fixtures; fuzz the ladder for
  oscillation; prove termination under the move cap.
- **Files:** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js).
- **Gate:** accounting identity + fuzz green; `npm run compare` within baseline.

### Week 6 — Detection + rating correctness
- **Deliverables:** **B-01** bucket `detect()` by discipline pair and assert the candidate ceiling;
  **B-08** door rating takes the higher of both rooms' programs; **B-07** furniture respects door swings.
- **Files:** [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js), [index.js](file:///e:/Rajkumar/3d-arch-model/server/lib/index.js), [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js), [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js), tests.
- **Gate:** candidate ceiling + clearance assertions; suite green.

### Week 7 — Determinism + fidelity
- **Deliverables:** **B-14** seed in the brief, echoed in `done`, two runs byte-identical; **B-10** velocity
  rule rejects over-limit duct shrinks; **B-13** per-program eye height, dwell and corner easing.
- **Files:** [planner.js](file:///e:/Rajkumar/3d-arch-model/server/agents/planner.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [walkthrough.js](file:///e:/Rajkumar/3d-arch-model/server/lib/walkthrough.js), [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js).
- **Gate:** two-run determinism test; velocity rejection test; suite green.

### Week 8 — Services as polylines + fittings (B-09)
- **Deliverables:** polyline route per service with priced bends, so takeoff stops over-running and
  drawings stop drawing reroutes as parallel translations.
- **Files:** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), tests.
- **Gate:** bend count and fitting lines asserted; `npm run compare` within baseline.

### Week 9 — Import fidelity (B-11, B-12)
- **Deliverables:** bulge→arc, block explode, spline approximation to tolerance; ODA/LibreDWG sidecar with
  the same `parsePlan` contract.
- **Files:** [geom.js](file:///e:/Rajkumar/3d-arch-model/server/lib/geom.js), [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js), new `scripts/dwg2dxf.*`, tests.
- **Gate:** curved-shopfront fixture round-trips; suite green.

### Week 10 — Cost output (B-15, B-16)
- **Deliverables:** labour / plant / preliminaries split per row, preliminaries as its own percentage line;
  `GET /boq.csv` and `/boq.xlsx` on the done payload.
- **Files:** [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), tests.
- **Gate:** CSV/XLSX parsed back and reconciled to the model total; suite green.

### Week 11 — Sheet output (B-17, B-18)
- **Deliverables:** `/sheets.pdf` headless print pass, one PDF per sheet number; revision block with `rev`
  on `done` and superseded copies kept.
- **Files:** new `scripts/sheets-pdf.js`, [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), tests.
- **Gate:** PDF page-count + text golden test; revision round-trip; suite green.

### Week 12 — Run persistence + streaming (B-19, B-21, B-22)
- **Deliverables:** run id, `runs/` on disk, `GET /run/:id` replay; 15 s SSE heartbeat with
  `Last-Event-ID` reconnect; baseline merged on main only.
- **Files:** [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [sse.js](file:///e:/Rajkumar/3d-arch-model/server/sse.js), [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js), CI.
- **Gate:** replay returns the stored run; heartbeat frame asserted; suite green.

### Week 13 — Platform hardening (B-20, B-23, B-24)
- **Deliverables:** signed-cookie auth + per-session rate limit on `/run`; viewer keyboard orbit and
  `prefers-reduced-motion`; locale bundle for title block and notes.
- **Files:** [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), tests.
- **Gate:** auth + rate-limit tests; reduced-motion branch asserted; suite green.

### Week 14 — Hardening + scale
- **Deliverables:** fuzz resolver and intake; mall-scale performance budget in `grid.stats`; CI matrix on
  Node 20/22; flaky-test purge (deterministic suite, the "rocket-grade" bar).
- **Files:** tests + `.github/workflows/compare.yml`.
- **Gate:** 3× consecutive green runs locally and in CI; no test over its time budget.

### Week 15 — Release
- **Deliverables:** README rewrite (run, sheets, workflows, skills, limits), version `1.0.0`, CHANGELOG,
  annotated tag `v1.0.0`, catalogue-parity site published.
- **Files:** [README.md](file:///e:/Rajkumar/3d-arch-model/README.md), [package.json](file:///e:/Rajkumar/3d-arch-model/package.json), new `CHANGELOG.md`.
- **Gate:** clean clone → `npm install && npm test && npm start`; tag pushed.

---

## 4. Sequencing rules

- **Content before platform.** Weeks 1–4 make the catalogue promise visible and never touch the engine.
- **Nothing is claimed that cannot be run.** Where the ad shows a produced artefact (coordination plan,
  example #1–#5), the page links to the real run that produced it, and states its own numbers.
- **One branch per week**, failing test first, gate `npm test` (Weeks 1–4) or `npm test && npm run compare`
  (Weeks 5+).
- **Never** start a week on a red gate. A red gate is an incident, not a schedule slip.

## 5. Risks / assumptions

- The ad's `Register` / `Book an appointment` links (`lnkd.in/...`) are kept as-is; no payment integration.
- The 19 lesson titles behind the ad's lock icons are not visible in the catalogue, so the syllabus lists
  **our** 19 lessons under the catalogue's five module titles, and says so.
- The catalogue's "visual representation" disclaimer is reproduced verbatim: the app's output is the claim,
  the video was the illustration.
- Assumes Node ≥ 20 and no API key (deterministic planner fallback).

## 6. Definition of done

A clean clone runs `npm install && npm test && npm start`; the masterclass page carries every C-item in §1
word for word; the syllabus shows 5 modules · 19 lessons with the ad's locks; the coordination plan sheet,
the agent-activity strip and the run timer are real and reproducible; all five "Workflow Example" pages
name their catalogue example; the six sheets export as PDF/CSV/XLSX with revisions; the resolver's
accounting identity holds on every fixture; and the suite is deterministic and green in CI.
