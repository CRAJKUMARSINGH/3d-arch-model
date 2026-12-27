# ACTION PLAN — AEC Forge (`3d-arch-model`)

**This file is the single source of truth for the plan.** It carries the current
course-completion plan and its true status. The engine build that precedes it is
complete and summarised in [Part I](#part-i--engine-build-of-record-complete).
The predecessor plans [`ACTION PLAN v1.1.md`](ACTION PLAN v1.1.md) and
[`ACTION PLAN v1.2.md`](ACTION PLAN v1.2.md) are **historical**.

**Catalogue (source of truth for content parity):** `CODE JUNCTION/WhatsApp Unknown 2026-12-25 at 11.35.49 AM/`
— the LinkedIn offer *"Master Claude Code and Codex in just 3 hours for Architecture and ID"*
(Naman Mehta, Founder, IntelliBuild Group — $120, was $500, "Last 3 seats left", "Selling fast").
Thirteen screenshots read on 2026-12-26; the inventory in [Catalogue](#catalogue-inventory-c-items--the-promise-transcribed)
is transcribed from them, not paraphrased.

**Repo:** `E:\Rajkumar\3d-arch-model` · **Node ≥ 20**

**Gate for every week (non-negotiable):** `npm test` green (plus `npm run compare`
once the week touches the engine) before the next week starts. A red gate stops
the line. Failing test first.

## Core principle

> **Written content must stand alone.** Audio and narration are enhancements
> only. A learner with speakers muted must still be able to understand and
> complete every lesson.

The catalogue advertises **5 modules · 19 lessons** — a parity invariant that does
not change. Module 0 (orientation) is a guided written tour, not a counted lesson.

---

## Part I — Engine build of record (complete)

Fifteen weeks, one branch per week, failing test first, shipped 2026-12-26 — the
1.0.0 engine and then the 1.1.0 model (audio lessons, CAD round-trip, multi-storey
levels, depth schedules, run analysis). The per-week files in
[`weeks/`](weeks/00-index.md) are the order of record and `docs/backlog.md` holds
the engine ids each week closes.

| week | delivers | closes |
| --- | --- | --- |
| 01 | server, static shell, fixture registry | — |
| 02 | plan contract, JSON and DXF read | B-11, B-12 |
| 03 | rooms from plate, grid, columns | B-07 |
| 04 | six agents, seeded element emission | B-08, B-14 |
| 05 | stage order, SSE run stream, done payload | B-04, B-05 |
| 06 | per-family spatial index, severity | B-01 |
| 07 | move ladder, exceptions, no silent drops | B-02, B-03, B-06, B-10 |
| 08 | ten sheets, title blocks, revisions | B-17, B-18 |
| 09 | measured BOQ, CSV, XLSX, DXF, BCF, PDF | B-09, B-15, B-16 |
| 10 | camera from circulation, viewer, captions | B-13 |
| 11 | run store, replay, diff, compare gate | B-19, B-21, B-22 |
| 12 | session cookie, per-session budget | B-20 |
| 13 | sheet locale, `en` and `de` | B-23, B-24 |
| 14 | lesson audio, narration, μ-law | B-25 |
| 15 | course surfaces, certificate, 1.0.0 | — |

[`test/backlog.test.js`](test/backlog.test.js) holds the order: weeks 01–15 with no
gap, every backlog item claimed by exactly one week, and a gate plus a failing
test before every week's code.

---

## Part II — Course completion (current)

Written-first course completion on top of the shipped engine. The catalogue's
**5 modules · 19 lessons** is fixed and must not change.

### The 15 weeks

| Week | Focus | Gate | Status |
| --- | --- | --- | --- |
| 1 | Written units — Module 0 + lessons 1-1…1-4 | learn.html renders the units; suite green | ✅ done (`1fc6ea5`) |
| 2 | Written units — Module 2 (2-1…2-4) | suite green | ✅ done (`38112c3`) |
| 3 | Written units — Module 3 (3-1…3-4) | suite green | ✅ done (`38112c3`) |
| 4 | Written units — Module 4 (4-1…4-2) | suite green | ✅ done (`38112c3`) |
| 5 | Written units — Modules 5–6 (5-1…5-2, 6-1…6-3) | suite green | ✅ done (`38112c3`) |
| 6 | Offline audio set committed & guarded | fresh clone plays audio / `npm run audio:commit-check` | ✅ done |
| 7 | Narrated walkthroughs for every fixture | manifest covers demo/clinic/mall/stack | ✅ done |
| 8 | Persistent learner progress across restarts | `data/progress.json` round-trip | ✅ done |
| 9 | Catalogue title parity with the advertised offer | syllabus titles match the ad | ✅ done — parity holds at every level the ad shows (its 19 lesson rows are padlocked) |
| 10 | Interactive exercises + quizzes per module | quiz state persists with progress | ✅ done |
| 11 | Visual diagrams & annotated sheets per lesson | figures render offline | ✅ done (`3d23974`) |
| 12 | Masterclass / offer page polish | offer page audit green | ✅ done (`9b0bfae`, `bf03daa`) |
| 13 | Accessibility & hardening | keyboard + reduced-motion pass | ✅ done (`b171c84`) |
| 14 | Full persona + regression testing | three personas, 90% coverage, zero dead ends | ✅ done (`e307452`) |
| 15 | Release v1.2.0 | `npm run release` + signed tag | ✅ done (`789e7d3`, tag `v1.2.0`) |

### Status — 2026-12-27

**Done.** Weeks 1–15.

- All 19 lessons stand alone in writing — 20 `.unit` blocks (Module 0 + 19
  lessons: objectives, explanation, exercise, failure modes, checkpoint) in
  [`public/learn.html`](public/learn.html).
- Offline audio committed and guarded, per-fixture narrated walkthroughs,
  persistent progress at `data/progress.json`, and per-module quizzes.
- Accessibility pass (`b171c84`) and a three-persona regression suite with a 90%
  coverage floor (`e307452`).
- One drawn figure per written unit (`3d23974`): all 20 `.unit` blocks in
  [`public/learn.html`](public/learn.html) open with an inline SVG built only from
  the engine's real constants, captioned and labelled, held by
  [`test/figures.test.js`](test/figures.test.js) (384 pass / 0 fail).
- Offer page audit and polish (`9b0bfae`, `bf03daa`): the six pages that showed a
  bare "Skip to content" link (they carry `class="skip"` but never defined
  `.skip`) now park it off-canvas until focused; every public page carries a
  `meta description`; and `/masterclass` states what the repository is for
  (learning product / reference engine / masterclass companion), that the lessons
  are written first, and links the written lessons and the app.
  [`test/offer.test.js`](test/offer.test.js) holds the line (389 pass / 0 fail).
- Catalogue title parity (Week 9) re-audited against the ad's own screenshots and
  closed: the offer page and the syllabus keep the catalogue's five module titles
  and name our nineteen lessons under them, and the ad's nineteen lesson rows are
  padlocked, so no lesson title is ever shown to match.
- Release **v1.2.0** cut: `npm run release` green (380 pass / 0 fail, compare
  within baseline, limits parity 7 of 7, clean pack) and the annotated tag
  `v1.2.0` pushed.

**Closed.** Week 9 — catalogue title parity, closed as **parity-complete**. The
ad exposes the five module titles (with their `4/4/4/4/3` counts) but keeps all
nineteen lesson rows padlocked, so the individual lesson titles are never shown
by the catalogue. [`public/syllabus.html`](public/syllabus.html) uses those exact
five module titles and names **our** nineteen lessons under them, stating so on
the page; [`public/masterclass.html`](public/masterclass.html) carries the same
five titles. Parity therefore holds at every level the ad actually shows, and
there is nothing further to match unless the ad's own lesson titles are published.

**Open.** Nothing. All fifteen weeks of Part II are done: every week that can be
implemented in-tree has landed, and Week 9 is closed as parity-complete.

**External gaps.** Real TTS voice assets (needs `OPENAI_API_KEY`) and the recorded
3-hour masterclass session (produced outside the repo).

### Sequencing rules

- **Content before platform.** A week that changes what the learner reads never
  touches the engine.
- **Nothing is claimed that cannot be run.** Where the ad shows a produced
  artefact, the page links to the real run that produced it and states its own
  numbers.
- **One branch per week**, failing test first, gate `npm test` (plus
  `npm run compare` once the week touches the engine) before the next week starts.
- **Never** start a week on a red gate. A red gate is an incident, not a schedule
  slip.

### Definition of done

The course is complete when Week 9 is closed or explicitly descoped,
and a clean clone runs `npm install && npm test && npm start` with every lesson
standing alone in writing and the v1.2.0 gates green.

---

## Catalogue inventory (C-items — the promise, transcribed)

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

## References

- [`ACTION PLAN v1.1.md`](ACTION PLAN v1.1.md) · [`ACTION PLAN v1.2.md`](ACTION PLAN v1.2.md) — **historical**; superseded by this file.
- [`weeks/`](weeks/00-index.md) — the week-by-week engine build of record.
- [`docs/backlog.md`](docs/backlog.md) — the engine ids (B-01…B-25).
- `CODE JUNCTION/` — the catalogue screenshots and transcripts (gitignored).
