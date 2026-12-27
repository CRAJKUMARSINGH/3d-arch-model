# ACTION PLAN v1.2 — written-first course completion

> **Historical.** Superseded by [`ACTION PLAN.md`](ACTION PLAN.md), the single
> source of truth, which carries the same 15-week course plan with its true
> status. Kept for the record.

Source: `CODE JUNCTION/gw.txt` (15-week plan, written 2026-12-26).

## Core principle

> **Written content must stand alone.** Audio and narration are enhancements
> only. A learner with speakers muted must still be able to understand and
> complete every lesson.

The catalogue advertises **5 modules · 19 lessons** — that count is a parity
invariant and does not change. Module 0 (orientation) is a guided written
tour, not a counted lesson.

## Weeks

| Week | Focus | Gate |
|---|---|---|
| 1 | Self-contained written units: Module 0 orientation + Module 1 lessons 1-1…1-4 (objectives, explanation, exercise, failure modes, checkpoint) | learn.html renders the units; suite green |
| 2 | Same treatment: Module 2 (2-1…2-4) | suite green |
| 3 | Same treatment: Module 3 (3-1…3-4) | suite green |
| 4 | Same treatment: Module 4 (4-1…4-2) | suite green |
| 5 | Same treatment: Modules 5–6 (5-1…5-2, 6-1…6-3) | suite green |
| 6 | Offline audio set committed & guarded (`audio/commit-check`) | fresh clone plays audio |
| 7 | Narrated walkthroughs for every fixture | manifest covers demo/clinic/mall/stack |
| 8 | Persistent learner progress across restarts | `data/progress.json` round-trip |
| 9 | Catalogue title parity with the advertised offer | syllabus titles match the ad |
| 10 | Interactive exercises + quizzes per module | quiz state persists with progress |
| 11 | Visual diagrams & annotated sheets per lesson | figures render offline |
| 12 | Masterclass / offer page polish | offer page audit green |
| 13 | Accessibility & hardening | keyboard + reduced-motion pass |
| 14 | Full persona + regression testing | three personas, 90% coverage, zero dead ends |
| 15 | Release v1.2.0 | `npm run release` + signed tag |

## Weeks 1–5 — done

- `learn.html`: Module 0 card is a written orientation unit (what the tour
  shows, the nine stages, a do-it checklist); every article 1-1…6-3 gains a
  `.unit` block — objectives, explanation, exercise, failure modes, checkpoint
  — alongside the existing transcript and player.
- Written units are additive: narration scripts and rendered audio are
  unchanged, so no re-render is needed. 20 `.unit` blocks total (Module 0 +
  the 19 lessons).
- Shipped in `1fc6ea5` (Week 1) and `38112c3` (Weeks 2–5, the 15 lessons of
  modules 2–6). `npm test` 370/370 green.

## Status

- Weeks 1–5 (P-24 written core): **done** — all 19 lessons stand alone in
  writing.
- Weeks 6–8 already hold in the tree (offline audio committed and guarded,
  per-fixture walkthroughs, persistent progress at `data/progress.json`).
- One-command course gate: `npm run course:smoke` runs the suite, the compare and
  the audio guard together (`scripts/course-smoke.js`).
- Weeks 9–15 remain open; Week 9 (catalogue title parity) is the next content
  gap, since the advertised lesson titles are not visible in the source link.
