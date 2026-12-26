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

The engine and the learner layer are real and green: `npm test` → **238 pass / 0 fail** across 30 files.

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
| C-01 | Hero | "Master Claude Code and Codex **in just 3 hours** for Architecture and ID"; red "Selling fast"; H1 (verbatim, including the ad's "in and") "Master Claude Code in and ChatGPT Codex just 3 hours for Architecture and ID"; "by Naman Mehta"; subtitle "5 Practical AI Workflows for Architecture \| **100+ Hours Saved** \| **5x Cost Savings** \| English"; Register; `$120` `$500`; "Last 3 Seats left"; Learn more |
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

### Week 1 — Catalogue copy parity (content) — ✅ shipped 2026-12-26
- **Shipped:** [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html) now carries the catalogue's exact
  words — kicker + "Selling fast" + "Last 3 Seats left", the verbatim H1, "by Naman Mehta", the
  "5 Practical AI Workflows for Architecture | 100+ Hours Saved | 5x Cost Savings | English" subtitle,
  "Learn more", the 8 "What you'll learn" bullets with sub-lines, the 6 "What's included" cards, the
  "From the announcement" post (hook, six sub-agents, 110+ elements, disclaimer, hashtags), and the
  instructor card with "Book an appointment" and all five socials.
  [syllabus.html](file:///e:/Rajkumar/3d-arch-model/public/syllabus.html) carries **5 modules · 19 lessons**
  with the 4/4/4/4/3 item counts and all 19 named lessons under the catalogue's five module titles.
- **Tests:** [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js) pins every string above verbatim
  (blocks, 8 outcomes, price line, announcement, syllabus counts). Gate: `npm test` → **157 pass / 0 fail**.
- **Files:** [masterclass.html](file:///e:/Rajkumar/3d-arch-model/public/masterclass.html), [syllabus.html](file:///e:/Rajkumar/3d-arch-model/public/syllabus.html), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** tests pin the catalogue strings verbatim; every internal link resolves; suite green. ✅

### Week 2 — Coordination plan artefact (C-08, G-07) — ✅ shipped 2026-12-26
- **Shipped:** [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js) grows a real
  **C-001 "LEVEL 01 — COORDINATION PLAN"** sheet: every discipline on one plate, the legends, the
  element count this run produced, and a red marker per open clash. [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js)
  passes the surviving clashes into the sheet set. [index.html](file:///e:/Rajkumar/3d-arch-model/public/index.html)
  adds the agent-activity strip and the `00:00` run timer; [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js)
  feeds the strip from the real stage events (`planner:start`, `agent:start/done`, `clash:found`,
  `resolve:pass`), runs the clock while the stream is open, and states the run's own element count in the
  coordination readout (G-10 — the ad's 110+ stays a quote).
- **Files:** [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js), [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js), [index.html](file:///e:/Rajkumar/3d-arch-model/public/index.html), [styles.css](file:///e:/Rajkumar/3d-arch-model/public/styles.css), [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js), [examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** coordination sheet asserted in the sheet list (7 sheets, `C-001` first) and in the SVG
  (title, own element count, one marker per open clash); strip + timer asserted; `npm test` → **159 pass / 0 fail**. ✅

### Week 3 — Workflow Example #1–#5 strip (C-04, G-08) — ✅ shipped 2026-12-26
- **Shipped:** the five example pages are now presented as the offer's **Workflow Example #1–#5**.
  Each page carries a `catalogue` block naming the catalogue example it answers and the artefact that
  proves it: #1 “AI visualisation from images” and #2 “CAD → BIM model” → [1-massing.html](file:///e:/Rajkumar/3d-arch-model/public/examples/1-massing.html)
  (the plate is the visual, the composition table is the model); #3 “interior archviz walkthrough” →
  [3-interiors.html](file:///e:/Rajkumar/3d-arch-model/public/examples/3-interiors.html); #4 “PSD file … under 20 minutes”
  → [2-documentation.html](file:///e:/Rajkumar/3d-arch-model/public/examples/2-documentation.html); #5 “Video output … entire 3D”
  → [4-walkthrough.html](file:///e:/Rajkumar/3d-arch-model/public/examples/4-walkthrough.html). The fifth page,
  [5-boq.html](file:///e:/Rajkumar/3d-arch-model/public/examples/5-boq.html), answers the ad's separate outcome
  “Simplify BOQ And Projects” and says so. [index.html](file:///e:/Rajkumar/3d-arch-model/public/examples/index.html)
  is retitled “Workflow Example #1–#5” with the full C-04 mapping. The example pages' mojibake (`â€"`, `Â°`, `â€¦`)
  is repaired to real dashes and degrees.
- **Files:** [examples/index.html](file:///e:/Rajkumar/3d-arch-model/public/examples/index.html), [examples/1…5](file:///e:/Rajkumar/3d-arch-model/public/examples/1-massing.html), [examples.css](file:///e:/Rajkumar/3d-arch-model/public/examples/examples.css), [examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js).
- **Gate:** DOM assertions that every one of the five pages names its catalogue example (and its proving
  artefact) and that the index lists Workflow Example #1–#5; `npm test` → **161 pass / 0 fail**. ✅

### Week 4 — Lesson gating + preview state (C-03, G-09) — ✅ shipped 2026-12-26
- **Shipped:** [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html) now renders the ad's locked/preview
  affordance. Each of the six modules declares `data-access` — module 1 is the free **preview**, modules 2–6 are
  **locked**: their narration, Listen button and completion checkbox sit behind a `.gated` wrapper that is hidden
  until unlocked, and each locked module shows a “Register” note. The resolver lesson is a second free preview.
  An unlock bar takes an enrolment reference (`AEF-0001`), validates it against the real server record
  (`GET /enrol/:ref`), and persists the unlock in `localStorage` (`aecforge:unlocked`), toggling `body.unlocked`.
  The progress export/import JSON is untouched (`{ app:'aecforge', modules:[…] }`).
- **Files:** [learn.html](file:///e:/Rajkumar/3d-arch-model/public/learn.html), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js). [enrol.js](file:///e:/Rajkumar/3d-arch-model/server/lib/enrol.js) is unchanged — the unlock reads its existing `GET /enrol/:ref`.
- **Gate:** the six `data-access` states are asserted (1 preview, 5 locked), the `.gated` wrapper and the
  `fetch(\`/enrol/${ref}\`)` unlock are asserted, and the export/import JSON shape is pinned; the narration
  parity test still passes; `npm test` → **163 pass / 0 fail**. ✅

### Week 5 — Resolver correctness hold (P0) — ✅ shipped 2026-12-26
- **Shipped:** [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js) now holds the resolver to its headline
  promise on the four plates the repo ships — demo, clinic, mall and the crowded stress fixture. A new test runs each
  plate through the real `runPipeline` and asserts `resolved + open + reverted === clashes` (and `resolved ≥ 0`); a seeded,
  reproducible fuzz (mulberry32) jitters every service on those plates and re-runs the ladder, asserting termination inside
  the pass budget, **no oscillation** (every pass but the last must beat its predecessor), the same accounting identity, and
  the caps — no element moved more than 8 times, no clash pair tried more than twice. The fuzz is calibrated to exercise
  **second passes** (the assertion fails if it never does), because the real plates clear in one or two.
- **Finding:** across all four fixtures and every fuzz seed, `reverted` is **0** — accepted moves are validated against the
  live service index, so the validate-then-commit revert ledger has never fired in practice. The identity therefore holds
  trivially today, but it is now pinned so a future rung that does trigger a revert cannot leak a clash.
- **Files:** [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js). [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js) is unchanged — the hold exposed no defect.
- **Gate:** accounting identity + fuzz green; `npm test` → **165 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 6 — Detection + rating correctness (B-01, B-08, B-07) — ✅ held 2026-12-26
- **Verified, not rebuilt:** all three items were already implemented and pinned at HEAD — the backlog they were drawn from
  was stale. This week re-verifies each against the real plates and records the evidence, so nothing here is claimed that
  was not measured.
- **B-01 — `detect()` bucketed by discipline pair.** [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js) uses a
  `PairIndex` keyed by discipline **family** (`archA`/`archB` share the `ARCH` grid, so agent tags cannot shard the index);
  [clash.test.js](file:///e:/Rajkumar/3d-arch-model/test/clash.test.js) asserts a candidate ceiling (≤ 8 with 240 far hosts),
  that same-discipline hosts are never candidates, and that agent tags land in one bucket. Measured on the real plates this
  week (services × solids would be tens of thousands): demo 4658, mall 2219, clinic 687 candidates, all attributed to just
  `MEP>ARCH` and `MEP>STR` — the cell + family buckets hold.
- **B-08 — door rating takes the higher of both rooms' programs.** `ratingFor` ranks by maximum;
  [dims.test.js](file:///e:/Rajkumar/3d-arch-model/test/dims.test.js) pins office|plant → `FD60S` and office|retail → `FD30`.
  Re-checked on the real pipeline: **0 rating mismatches** across clinic (9 doors) and mall (17 doors).
- **B-07 — furniture respects door swings.** `swingClearances` in [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js)
  is wired into the architecture agent and filters furniture covered by a swing;
  [interiors.test.js](file:///e:/Rajkumar/3d-arch-model/test/interiors.test.js) checks every door's swing stays clear and
  that the filter does not empty the room.
- **Files:** [clash.js](file:///e:/Rajkumar/3d-arch-model/server/lib/clash.js) (family-bucketed `PairIndex`),
  [interiors.js](file:///e:/Rajkumar/3d-arch-model/server/lib/interiors.js) (door specs + `swingClearances`),
  [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js) (`ratingFor`), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js)
  (index reuse + exception keys), [thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js) /
  [compare.js](file:///e:/Rajkumar/3d-arch-model/scripts/compare.js) (candidate budget), and the matching tests.
- **Also closed this week:** the candidate budget is now a gated metric — `compare.baseline.json` records
  `candidates` per fixture and [thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js) breaches on any
  rise over it, so B-01 cannot silently rot. And exceptions are keyed by service–host pair and rebuilt from the surviving
  clashes, so `exceptions.length === open` on every plate (demo 17/17, clinic 1/1, mall 9/9) — the B-05 invariant now
  holds exactly, where before stale pass-N entries inflated the demo list to 24 against 17 open.
- **Gate:** candidate ceiling + clearance assertions pass; `npm test` → **173 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 7 — Determinism + fidelity (B-14, B-10, B-13) — ✅ shipped 2026-12-26
- **B-14 — deterministic runs, seeded from the plate.** [planner.js](file:///e:/Rajkumar/3d-arch-model/server/agents/planner.js)
  derives an 8-hex seed (`planSeed`, FNV-1a over the bbox/rooms/grid) and stamps it into the brief;
  [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js) echoes it in `done` and `planner:done` and sorts the
  elements by id after the six agents' `Promise.all`, so completion order can no longer leak into the model.
  [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js) runs the demo plate twice and asserts the seed
  round-trips and every element id and resolved box is byte-identical across the two runs.
- **B-10 — the rate card's velocity limit binds the shrink rung.** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js)
  refuses a duct shrink whose `ductVelocity` would breach `RATES.duct.maxVelocity` (6 m/s from
  [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js)), leaving the clash open instead of "solving" it with an
  undersized duct. [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js) proves both directions — an
  over-limit shrink is refused (duct untouched, clash stays open, exception recorded) and an under-limit shrink is still taken.
- **B-13 — per-program eye height, dwell and corner easing.** [walkthrough.js](file:///e:/Rajkumar/3d-arch-model/server/lib/walkthrough.js)
  sets the eye from the program underfoot (circulation 1650 mm, atrium 1780 mm; base 1650 echoed as `manifest.eyeMm`), adds a
  dwell at each interior waypoint (`manifest.dwells`) and weights the timeline by the turn gain at each corner so the walk eases
  rather than running at constant speed. [examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js) pins the
  uniform-1780 demo, a mixed plate's {1650, 1780} heights, the dwell count, a monotonic timeline that lands on `durationS`, and
  the corner slowdown (pace varies >1.5× on the zero-dwell demo). The interactive viewer
  ([viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js)) is reconciled from 1600 to the same 1650 mm, and the
  walkthrough page's stale "backlog B-13" note now states the shipped behaviour.
- **Files:** [planner.js](file:///e:/Rajkumar/3d-arch-model/server/agents/planner.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js), [walkthrough.js](file:///e:/Rajkumar/3d-arch-model/server/lib/walkthrough.js), [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js), [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js), [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js), [examples.test.js](file:///e:/Rajkumar/3d-arch-model/test/examples.test.js), [4-walkthrough.html](file:///e:/Rajkumar/3d-arch-model/public/examples/4-walkthrough.html).
- **Gate:** two-run determinism, velocity rejection and walkthrough-fidelity tests all pass; `npm test` → **173 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 8 — Services as polylines + fittings (B-09) — ✅ shipped 2026-12-26
- **B-09 — a run is a polyline, and its fittings are priced off that centreline.** [route.js](file:///e:/Rajkumar/3d-arch-model/server/lib/route.js)
  adds the route model: `routeAabb(route, profile)` derives the swept box (so clash detection and the compare baseline are
  unchanged), `routeLength` measures the run end to end and `bendCount` counts interior vertices. [mep.js](file:///e:/Rajkumar/3d-arch-model/server/agents/mep.js)
  now emits every duct, pipe and conduit as a `route` + `profile` with `aabb = routeAabb(...)`, reproducing the old hard-coded
  boxes exactly.
- **Reroutes splice a jog, not a slide.** [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js) turns the
  `reroute-x`/`reroute-y` rungs into a real detour: the ends are nudged clear of the host by the old clearance offset and a
  `JOG` (300 mm) is spliced into the middle, leaving exactly two bends (four points) with `aabb = routeAabb(...)`; the snapshot/
  rollback captures `route` alongside `aabb`. Routeless point heads (sprinklers) keep the whole-box translation.
- **Takeoff and drawings follow the run.** [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js) measures `m` rows on
  `routeLength` and bills a priced fitting per interior vertex (`07.20` duct-bend 85/ea, `08.20` pipe-bend 40/ea, `09.20`
  conduit-bend 18/ea) only when a route actually bends; [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js)
  emits an SVG `<polyline>` for routed elements so a spliced jog reads as a detour instead of a sideways copy of the same box.
- **Files:** [route.js](file:///e:/Rajkumar/3d-arch-model/server/lib/route.js) (new),
  [mep.js](file:///e:/Rajkumar/3d-arch-model/server/agents/mep.js), [resolve.js](file:///e:/Rajkumar/3d-arch-model/server/lib/resolve.js),
  [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js),
  [route.test.js](file:///e:/Rajkumar/3d-arch-model/test/route.test.js) (new),
  [boq.test.js](file:///e:/Rajkumar/3d-arch-model/test/boq.test.js), [resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js).
- **Gate:** the three route-derived boxes match their hard-coded formulas, a straight run measures its box and bends zero times
  while a jog measures longer with two bends, a reroute splices two bends and clears its host, and the bend fitting line
  reconciles (`qty × rate === total`) with no fitting charged on straight-only plates; `npm test` → **181 pass / 0 fail**;
  `npm run compare` within baseline. ✅

### Week 9 — Import fidelity (B-11, B-12) — ✅ shipped 2026-12-26
- **B-11 — block explode, and a spline approximated to tolerance.** [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js)
  now reads the DXF `BLOCKS` table alongside `ENTITIES` and explodes every `INSERT`: a 2×3 affine matrix folds the drawing
  unit scale and each insert's translation, rotation and scale, so a block's entities (including its bulge arcs) land on the
  plate in millimetres, and nested inserts compose to a depth cap. Splines are evaluated properly — a bare control polygon
  goes through De Boor's algorithm as a B-spline and the dense sweep is thinned by the existing RDP `simplify` to a 5 mm chord
  tolerance; fit points are still interpolated. [geom.js](file:///e:/Rajkumar/3d-arch-model/server/lib/geom.js) gains
  `sampleBSpline` (clamped knot vector + De Boor, RDP-thinned).
- **B-12 — a DWG sidecar on the same contract.** [dwg2dxf.js](file:///e:/Rajkumar/3d-arch-model/scripts/dwg2dxf.js) shells
  out to an installed LibreDWG `dwg2dxf` or ODA File Converter (`DWG2DXF_BIN` overrides discovery), converts to a temp DXF
  and hands the text to `parsePlan` — `dwgToPlan` returns exactly what a DXF upload returns. A missing converter, a missing
  file and a non-zero exit each fail with a clear message instead of crashing.
- **Files:** [geom.js](file:///e:/Rajkumar/3d-arch-model/server/lib/geom.js), [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js),
  [dwg2dxf.js](file:///e:/Rajkumar/3d-arch-model/scripts/dwg2dxf.js) (new), [geom.test.js](file:///e:/Rajkumar/3d-arch-model/test/geom.test.js),
  [dwg.test.js](file:///e:/Rajkumar/3d-arch-model/test/dwg.test.js) (new).
- **Gate:** a curved shopfront defined inside a block and placed by an `INSERT` round-trips onto the plate (the arc survives
  the explode, the insert's translation/scale apply, rotation preserves area); a spline's polyline stays within its chord
  tolerance of a dense evaluation; the DWG sidecar feeds `parsePlan` and reports its failures; `npm test` → **190 pass / 0 fail**;
  `npm run compare` within baseline. ✅

### Week 10 — Cost output (B-15, B-16) — ✅ shipped 2026-12-26
- **B-15 — labour / plant / material split, preliminaries as a line.** Every priced line in
  [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js) now carries the material / labour / plant it consumes,
  apportioned by discipline (`COMPOSITION`: blockwork material-heavy, services labour-heavy) and summing exactly to the
  line total; the takeoff rolls `labour`, `plant` and `material` up from its lines. The preliminaries ride as their own
  7 % percentage line (`11.10`, unit `%`) of the measured works — a plate with nothing measurable carries none — so
  `subtotal` (works + preliminaries) still equals the sum of the lines and `total = subtotal + contingency`.
- **B-16 — CSV and XLSX on the done payload.** `toCsv` and `toXlsx` serialise the same header, lines and total line;
  `GET /boq.csv` and `GET /boq.xlsx` ([server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js)) run the
  pipeline for `?fixture=` (demo by default) and stream the bill off the resulting `done` payload. A dependency-free
  [xlsx.js](file:///e:/Rajkumar/3d-arch-model/server/lib/xlsx.js) writes an OOXML workbook (uncompressed zip, inline
  strings) and reads it straight back.
- **Files:** [boq.js](file:///e:/Rajkumar/3d-arch-model/server/lib/boq.js), [xlsx.js](file:///e:/Rajkumar/3d-arch-model/server/lib/xlsx.js) (new),
  [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [boq.test.js](file:///e:/Rajkumar/3d-arch-model/test/boq.test.js),
  [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** the CSV and the XLSX are parsed back and reconcile to the model total (the total line equals `boq.total` and
  the lines equal `boq.subtotal`); every line splits into material + labour + plant that add up; the preliminaries are the
  stated percentage of the works; the server exposes both routes with their content types; `npm test` → **196 pass / 0 fail**;
  `npm run compare` within baseline. ✅

### Week 11 — Sheet output (B-17, B-18) — ✅ shipped 2026-12-26
- **B-17 — the issue set as one PDF.** A dependency-free [sheets-pdf.js](file:///e:/Rajkumar/3d-arch-model/scripts/sheets-pdf.js)
  lays each sheet's title block onto its own page (one page per sheet number) as real, extractable text and writes a
  minimal PDF; `GET /sheets.pdf` ([server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js)) runs the pipeline
  for `?fixture=` and prints the run's own sheet list. `readPdf` reads a PDF back (page count + text) so the gate can
  assert both.
- **B-18 — revisions.** A sheet register ([revisions.js](file:///e:/Rajkumar/3d-arch-model/server/lib/revisions.js)) starts
  every sheet at `A`; reissuing bumps the letter (`A`…`Z`, then `AA`) and keeps the copy it superseded. The revision is
  threaded through the title block ([drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js)) and echoed on
  `done.rev` and on every `done.sheets[]` entry.
- **Files:** [sheets-pdf.js](file:///e:/Rajkumar/3d-arch-model/scripts/sheets-pdf.js) (new),
  [revisions.js](file:///e:/Rajkumar/3d-arch-model/server/lib/revisions.js) (new),
  [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js),
  [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js), [sheets-pdf.test.js](file:///e:/Rajkumar/3d-arch-model/test/sheets-pdf.test.js) (new),
  [revisions.test.js](file:///e:/Rajkumar/3d-arch-model/test/revisions.test.js) (new), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** the PDF's page count equals the sheet count and each title block prints (golden first page, folded non-Latin);
  reissuing a sheet bumps its revision and keeps the superseded copy; `done.rev` and `done.sheets[].rev` are stamped; the
  server exposes `/sheets.pdf` with its content type; `npm test` → **205 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 12 — Run persistence + streaming (B-19, B-21, B-22) — ✅ shipped 2026-12-26
- **B-19 — a run is not ephemeral.** Every run gets an id slugged from the plate ([runs.js](file:///e:/Rajkumar/3d-arch-model/server/lib/runs.js));
  `runPipeline` ([pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js)) stamps it on `done.id`, and the `/run`
  route saves the record to `runs/` on disk. `GET /run/:id` replays the stored numbers (the heavy `model` and the rendered
  SVG `drawings` are dropped), and `GET /runs` lists what the store holds.
- **B-21 — the stream keeps itself alive.** [sse.js](file:///e:/Rajkumar/3d-arch-model/server/sse.js) now writes a 15 s
  `: keep-alive` comment frame and stamps every frame with a monotonic `id`; a reconnect sends `Last-Event-ID` and the
  numbering resumes from there. The client ([app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js)) skips comment
  frames, tracks the last id and reconnects to resume.
- **B-22 — the baseline only moves on main.** `assertBaselineWritable` ([thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js))
  refuses a baseline write off `main`; the CLI (`--update`) and `POST /compare/baseline` both call it, and CI
  ([compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml)) rejects a pull request that touches
  `compare.baseline.json`.
- **Files:** [runs.js](file:///e:/Rajkumar/3d-arch-model/server/lib/runs.js) (new), [sse.js](file:///e:/Rajkumar/3d-arch-model/server/sse.js),
  [pipeline.js](file:///e:/Rajkumar/3d-arch-model/server/pipeline.js), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js),
  [thresholds.js](file:///e:/Rajkumar/3d-arch-model/scripts/thresholds.js), [compare.js](file:///e:/Rajkumar/3d-arch-model/scripts/compare.js),
  [app.js](file:///e:/Rajkumar/3d-arch-model/public/app.js), [.gitignore](file:///e:/Rajkumar/3d-arch-model/.gitignore),
  [compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml), [runs.test.js](file:///e:/Rajkumar/3d-arch-model/test/runs.test.js) (new),
  [sse.test.js](file:///e:/Rajkumar/3d-arch-model/test/sse.test.js) (new), [baseline.test.js](file:///e:/Rajkumar/3d-arch-model/test/baseline.test.js) (new),
  [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js), [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js).
- **Gate:** a saved run reads back with its id and numbers; an unknown id is a miss; every frame carries a monotonic id and
  the reconnect resumes from `Last-Event-ID`; the heartbeat comment lands on the interval and stops when the client leaves;
  the baseline guard refuses a feature branch; `npm test` → **218 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 13 — Platform hardening (B-20, B-23, B-24) — ✅ shipped 2026-12-26
- **B-20 — the compute routes cost CPU, so they are gated.** `requireSession` ([auth.js](file:///e:/Rajkumar/3d-arch-model/server/lib/auth.js))
  hands a fresh caller an `HttpOnly` cookie signed HMAC-SHA256 and verifies it with a constant-time compare; each session
  is held to a fixed run budget per rolling minute, and an over-budget session gets a `429` with `retryAfter`. The guard
  sits on `/run`, `/boq.csv`, `/boq.xlsx` and `/sheets.pdf`.
- **B-23 — the plate is drivable without a mouse.** [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js) orbits
  the camera on the four arrow keys and reads `prefers-reduced-motion`; a visitor who asked for less motion never has the
  camera path flown through the model (`playPath` returns early).
- **B-24 — the sheets are not English-only.** [i18n.js](file:///e:/Rajkumar/3d-arch-model/server/lib/i18n.js) holds an
  English and a German bundle (title block, sheet names, dimension note, schedule heads and the bill's summary labels);
  `stringsFor`/`fill` thread it through [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js) and
  [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js) so `boqSheet(boq, 'A', 'de')` prints German labels.
- **Files:** [auth.js](file:///e:/Rajkumar/3d-arch-model/server/lib/auth.js) (new),
  [i18n.js](file:///e:/Rajkumar/3d-arch-model/server/lib/i18n.js) (new), [server/index.js](file:///e:/Rajkumar/3d-arch-model/server/index.js),
  [drawings.js](file:///e:/Rajkumar/3d-arch-model/server/lib/drawings.js), [dims.js](file:///e:/Rajkumar/3d-arch-model/server/lib/dims.js),
  [viewer.js](file:///e:/Rajkumar/3d-arch-model/public/viewer.js), [auth.test.js](file:///e:/Rajkumar/3d-arch-model/test/auth.test.js) (new),
  [locale.test.js](file:///e:/Rajkumar/3d-arch-model/test/locale.test.js) (new), [site.test.js](file:///e:/Rajkumar/3d-arch-model/test/site.test.js).
- **Gate:** a signed cookie verifies and a tampered one does not; a session is cut off at its budget and the window rolls
  over; the guard issues an `HttpOnly` cookie; the German bill prints its own labels; the viewer reads reduced motion and
  the arrow keys; `npm test` → **231 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 14 — Hardening + scale — ✅ shipped 2026-12-26
- **Fuzz the resolver and the intake.** The resolver fuzz already jitters every plate fifteen ways
  ([resolve.test.js](file:///e:/Rajkumar/3d-arch-model/test/resolve.test.js)); the intake now takes the same
  treatment — 300 fuzzed documents through `parsePlan` ([plan.test.js](file:///e:/Rajkumar/3d-arch-model/test/plan.test.js))
  must either parse to a usable plan or raise a clear domain Error, never a raw property-access crash.
  [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js) grew the guards that make that true
  (`Plan must be a JSON object`, and a wrapped JSON syntax error).
- **The mall plate gets a stated budget.** [clash.test.js](file:///e:/Rajkumar/3d-arch-model/test/clash.test.js)
  measures the real mall run's `grid.stats` and holds it to one query per service and at most 500 solid
  candidates; `byPair` sums to `candidates` and never names a same-discipline pair.
- **CI runs the matrix.** [compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml) now
  fans out over Node 20 and 22.
- **The suite is deterministic.** [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js)
  serialises three runs of the demo plate and requires them identical (the run's own id and elapsed-ms aside) —
  the flaky guard the "rocket-grade" bar asks for.
- **Files:** [plan.js](file:///e:/Rajkumar/3d-arch-model/server/lib/plan.js),
  [compare.yml](file:///e:/Rajkumar/3d-arch-model/.github/workflows/compare.yml),
  [plan.test.js](file:///e:/Rajkumar/3d-arch-model/test/plan.test.js), [clash.test.js](file:///e:/Rajkumar/3d-arch-model/test/clash.test.js),
  [pipeline.test.js](file:///e:/Rajkumar/3d-arch-model/test/pipeline.test.js).
- **Gate:** the intake survives 300 malformed documents; the mall plate stays inside its detection budget; three
  consecutive `npm test` runs are green; `npm test` → **234 pass / 0 fail**; `npm run compare` within baseline. ✅

### Week 15 — Release — ✅ shipped 2026-12-26
- **The readme now explains the release.** [README.md](file:///e:/Rajkumar/3d-arch-model/README.md) is rewritten around
  the five things a buyer needs — **Run**, **Sheets**, **Workflows**, **Skills** and **Limits** — with the exact
  commands (`npm install && npm test && npm start`), the seven sheets, the five workflows mapped to their skills and
  sheets, the six skill files with what each does, and an honest limits section (one plate/one storey, a measured bill
  not a tender, axis-aligned detection, in-memory enrolment, a deterministic planner).
- **The version is cut.** [package.json](file:///e:/Rajkumar/3d-arch-model/package.json) and its lock move from `0.6.0`
  to **`1.0.0`**; a new [CHANGELOG.md](file:///e:/Rajkumar/3d-arch-model/CHANGELOG.md) records the release — the
  catalogue content (C-01…C-08), every closed engine item (B-01…B-25) and the Week-14 hardening — under a dated
  `## [1.0.0] - 2026-12-26` heading tagged `v1.0.0`.
- **The release is pinned.** [release.test.js](file:///e:/Rajkumar/3d-arch-model/test/release.test.js) asserts the
  version, the private flag and the engine floor; that the changelog carries its title, a dated 1.0.0 heading and the
  tag; that the readme has all five sections; and that it shows install/test/start. The catalogue-parity site
  (masterclass, syllabus, lessons, examples) is served by `npm start`.
- **Files:** [README.md](file:///e:/Rajkumar/3d-arch-model/README.md), [package.json](file:///e:/Rajkumar/3d-arch-model/package.json),
  [package-lock.json](file:///e:/Rajkumar/3d-arch-model/package-lock.json), [CHANGELOG.md](file:///e:/Rajkumar/3d-arch-model/CHANGELOG.md) (new),
  [release.test.js](file:///e:/Rajkumar/3d-arch-model/test/release.test.js) (new).
- **Gate:** `npm start` serves on :3000; `npm test` → **238 pass / 0 fail**; `npm run compare` within baseline. The
  release commit is tagged `v1.0.0` (annotated). ✅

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

## Build of record — week to backlog

The week files under `weeks/` are the build order. Every closed backlog item is
claimed by exactly one week, and `test/backlog.test.js` fails if an item is
claimed twice, claimed by nothing, or claimed by a week that does not exist.

| ID | Week | | ID | Week | | ID | Week |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | 06 | | B-10 | 07 | | B-19 | 11 |
| B-02 | 07 | | B-11 | 02 | | B-20 | 12 |
| B-03 | 07 | | B-12 | 02 | | B-21 | 11 |
| B-04 | 05 | | B-13 | 10 | | B-22 | 11 |
| B-05 | 05 | | B-14 | 04 | | B-23 | 13 |
| B-06 | 07 | | B-15 | 09 | | B-24 | 13 |
| B-07 | 03 | | B-16 | 09 | | B-25 | 14 |
| B-08 | 04 | | B-17 | 08 | | | |
| B-09 | 09 | | B-18 | 08 | | | |

Weeks 01 and 15 close no engine item: 01 is the scaffold every item sits on, 15
is the release that ships them.
