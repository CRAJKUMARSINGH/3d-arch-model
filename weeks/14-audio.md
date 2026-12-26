---
week: 14
branch: w14-audio
gate: npm test
depends: 13
closes: [B-25]
---

## Objective

A lesson bed rendered offline — deterministic, intelligible, obviously synthetic —
plus captions cut from the same cue sheet, so a walkthrough is usable muted. And
the crowded plate that puts all three disciplines in one throat.

## Test first — `test/audio.test.js`

```js
test('μ-law round-trips a sample within tolerance', () => {
  for (const v of [-1, -0.5, 0, 0.25, 0.9]) {
    assert.ok(Math.abs(decode(encode(v)) - v) < 0.06, String(v));
  }
});

test('a rendered track is 8 kHz mono μ-law with a RIFF header', () => {
  const wav = render(['one', 'two'], { rate: 8000 });
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt16LE(20), 1, 'PCM format tag');
  assert.equal(wav.readUInt32LE(24), 8000);
});

test('captions cover every cue and never outlast the track', () => {
  const cues = cueSheet({ points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], dwells: [{ at: 0, program: 'circulation' }], durationS: 10 });
  assert.ok(cues.length >= 1);
  assert.ok(cues.at(-1).to <= 10);
});

test('the crowded plate converges all three disciplines', async () => {
  const done = await runPipeline(crowdedPlan(), () => {});
  assert.ok(done.clashes > 0);
  assert.equal(done.resolved + done.open + done.exceptions.length, done.clashes);
});
```

## Files

**`server/lib/mulaw.js`** — `encode`/`decode` on the standard μ-law table, `BIAS = 0x84`, `CLIP = 32635`.

**`server/lib/speech.js`** — formant synthesiser: three formants per vowel, rule-based consonant bursts, 120 ms crossfade at clause breaks.

**`server/lib/audio.js`** — RIFF writer, 8 kHz μ-law by default, `--pcm` for 16-bit.

**`server/lib/captions.js`** — cue sheet from the walk's dwells, one cue per program change, `to` clamped to the duration.

**`scripts/render-audio.js`** — nineteen lesson slugs plus one walkthrough per fixture into `audio/`, and `audio/manifest.json` with `{ cues, seconds }`.

**`test/lib/fixtures/crowded.js`** — two MEP agents and the structural frame on one 2 m throat.

## Gate

`npm test && npm run compare` — the fuzz runs `crowded` as a fourth plate.

## Done when

The books balance on all four plates and every walkthrough plays muted from its captions.
