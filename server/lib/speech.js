// Offline speech. Rule-based G2P, three-formant additive synthesis on a glottal pulse
// train. Crude, deterministic, dependency-free. Not a replacement for a provider voice.

const RATE = 22050;

const VOWELS = {
  a: [730, 1090, 2440], e: [530, 1840, 2480], i: [270, 2290, 3010],
  o: [570, 840, 2410], u: [300, 870, 2240], y: [300, 2200, 2900]
};

const FRICATIVE = { s: 5200, f: 4200, h: 2600, z: 4600, v: 3400, th: 5000, sh: 3000 };
const PLOSIVE = new Set(['p', 't', 'k', 'b', 'd', 'g']);
const NASAL = new Set(['m', 'n', 'ng']);

const phonemes = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/(th|sh|ch|ng)/g, ' $1 ')
    .split(/\s+/)
    .filter(Boolean);

// One glottal period of a pulse train, then three resonant peaks over it.
function voice(freqs, ms, amp) {
  const n = Math.round((ms / 1000) * RATE);
  const out = new Float32Array(n);
  const f0 = 118;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const pulse = (t * f0) % 1 < 0.12 ? 1 : 0;
    let s = 0;
    for (let k = 0; k < freqs.length; k++) {
      s += Math.sin(2 * Math.PI * freqs[k] * t) * (0.5 / (k + 1));
    }
    const env = Math.sin(Math.PI * (i / n)); // rise and fall, no clicks
    out[i] = pulse * s * env * amp;
  }
  return out;
}

function noise(freq, ms, amp) {
  const n = Math.round((ms / 1000) * RATE);
  const out = new Float32Array(n);
  let seed = 0x2545f491;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    const white = ((seed >>> 0) / 0xffffffff) * 2 - 1;
    lp += (white - lp) * (freq / RATE) * 2;
    out[i] = lp * Math.sin(Math.PI * (i / n)) * amp;
  }
  return out;
}

const silence = (ms) => new Float32Array(Math.round((ms / 1000) * RATE));

/** One word of samples. Vowel-ish letters get voiced formants, the rest get noise. */
function word(w) {
  const parts = [];
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2);
    if (FRICATIVE[two]) { parts.push(noise(FRICATIVE[two], 70, 0.16)); i++; continue; }
    if (NASAL.has(two)) { parts.push(voice([260, 1200, 2400], 60, 0.22)); i++; continue; }
    const ch = w[i];
    if (VOWELS[ch]) { parts.push(voice(VOWELS[ch], 105, 0.55)); continue; }
    if (FRICATIVE[ch]) { parts.push(noise(FRICATIVE[ch], 60, 0.16)); continue; }
    if (PLOSIVE.has(ch)) { parts.push(silence(28), noise(1800, 18, 0.3)); continue; }
    parts.push(voice([500, 1500, 2500], 55, 0.3));
  }
  return parts;
}

/** Seconds of speech for a script, measured off the synthesiser, not guessed. */
export const estimateSeconds = (text, { gapMs = 90, rate = 1 } = {}) =>
  synthesise(text, { gapMs, rate }).length / RATE;

/** Synthesise text to mono Float32 at 22 050 Hz. */
export function synthesise(text, { gapMs = 90, rate = 1 } = {}) {
  const chunks = [];
  for (const w of phonemes(text)) {
    for (const p of word(w)) chunks.push(p);
    chunks.push(silence(gapMs / rate));
    if (/[.,;:]$/.test(w)) chunks.push(silence(160));
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Float32Array(total);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}
