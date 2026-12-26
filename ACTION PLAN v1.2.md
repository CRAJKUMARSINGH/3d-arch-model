# ACTION PLAN v1.2 — written-first course completion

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

## Week 1 — in flight

- `learn.html`: Module 0 card becomes a written orientation unit (what the
  tour shows, the nine stages, a do-it checklist); articles 1-1…1-4 gain
  `.unit` blocks — objectives, explanation, exercise, failure modes,
  checkpoint — alongside the existing transcript and player.
- Written units are additive: narration scripts and rendered audio are
  unchanged, so no re-render is needed this week.
- Remaining modules follow the same `.unit` pattern in weeks 2–5.
