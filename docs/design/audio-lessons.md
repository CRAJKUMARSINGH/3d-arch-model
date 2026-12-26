# Audio lessons and a narrated walkthrough

## The gap

`syllabus.html` promises 5 modules · 19 lessons. `learn.html` ships six modules and a
resolver lesson — seven pages against nineteen named lessons, and nothing between them
but anchors. The Listen button is `speechSynthesis`: it works, it is not an artefact, it
cannot be downloaded, it does not survive a browser change, and it cannot be timed
against the walkthrough.

## The rule this has to obey

The suite runs with no network. Anything the gate asserts has to be producible on a
clean clone with `node` alone. So audio is **rendered, not fetched**.

## Two paths, one contract

`server/lib/speech.js` synthesises speech offline: rule-based grapheme-to-phoneme,
three-formant additive synthesis on a glottal pulse train, 22 050 Hz mono. It is
robotic and it is intelligible, which is enough for a lesson bed and honest about
what it is. `scripts/render-audio.js --tts` swaps in a provider (`OPENAI_API_KEY`,
`/v1/audio/speech`) and writes real voice for the same slugs.

Both paths emit the same thing: one 16-bit PCM WAV per lesson under `audio/`, and an
`audio/manifest.json` carrying slug, seconds, bytes and sha256. Nothing downstream
knows which path ran.

## Lessons are sections, not files

Nineteen narration files is nineteen headers to keep in step. `skills/narration/lessons.md`
holds all nineteen as `## <slug>` sections; `splitSections()` is the only reader. A
lesson with no section fails the gate, and a section with no lesson in the syllabus
fails it too — both directions.

## The walkthrough

The camera path already has a timeline, dwells and a duration. Cues hang off the same
manifest: one line per waypoint, placed at the dwell. Cue times must be monotonic and
inside `durationS`, asserted, so the voice cannot drift off the walk. Captions render
from the cue sheet, so the walkthrough is usable muted.

## What this does not do

It does not lipsync, it does not mix music, and it does not replace the written
transcript — the transcript stays the source and the audio is derived from it.
