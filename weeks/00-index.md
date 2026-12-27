# Build of record — AEC Forge

Fifteen weeks, one branch per week, failing test first. This index is the order of
record; each week's file below carries the reasoning and `docs/backlog.md` the
engine ids each week closes.

| week | branch | delivers | closes |
| --- | --- | --- | --- |
| 01 | `w01-scaffold` | server, static shell, fixture registry | — |
| 02 | `w02-intake` | plan contract, JSON and DXF read | B-11, B-12 |
| 03 | `w03-geometry` | rooms from plate, grid, columns | B-07 |
| 04 | `w04-agents` | six agents, seeded element emission | B-08, B-14 |
| 05 | `w05-pipeline` | stage order, SSE run stream, done payload | B-04, B-05 |
| 06 | `w06-clash` | per-family spatial index, severity | B-01 |
| 07 | `w07-resolve` | move ladder, exceptions, no silent drops | B-02, B-03, B-06, B-10 |
| 08 | `w08-sheets` | ten sheets, title blocks, revisions | B-17, B-18 |
| 09 | `w09-takeoff` | measured BOQ, CSV, XLSX, DXF, BCF, PDF | B-09, B-15, B-16 |
| 10 | `w10-walk` | camera from circulation, viewer, captions | B-13 |
| 11 | `w11-runs` | run store, replay, diff, compare gate | B-19, B-21, B-22 |
| 12 | `w12-guard` | session cookie, per-session budget | B-20 |
| 13 | `w13-locale` | sheet locale, `en` and `de` | B-23, B-24 |
| 14 | `w14-audio` | lesson audio, narration, μ-law | B-25 |
| 15 | `w15-release` | course surfaces, certificate, 1.0.0 | — |

Rules that hold for every week:

1. The test lands first, in the same commit as the code, and fails before the code exists.
2. No week starts on a red gate.
3. `npm run compare` runs from week 06 on and holds.
4. A week is one branch; it merges to `main` green or it does not merge.
