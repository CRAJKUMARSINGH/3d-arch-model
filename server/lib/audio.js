import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { synthesise } from './speech.js';
import { encode as mulawEncode, decode as mulawDecode } from './mulaw.js';
import { captionsFor, parseOverrides } from './captions.js';

export const RATE = 8000;          // μ-law, telephone
export const PCM_RATE = 22050;     // synthesis and the --pcm escape hatch
const SYNTH_RATE = 22050;

const CHAPTER_MAX = 12;
const CHAPTER_MIN_CHARS = 40;

/** Split `## slug` sections out of a narration document. */
export function splitSections(md) {
  const out = new Map();
  let slug = null;
  let body = [];
  for (const line of md.split(/\r?\n/)) {
    const head = /^##\s+([a-z0-9-]+)\s*$/.exec(line);
    if (head) {
      if (slug) out.set(slug, body.join('\n').trim());
      slug = head[1];
      body = [];
    } else if (slug) body.push(line);
  }
  if (slug) out.set(slug, body.join('\n').trim());
  return out;
}

/** Sentences, merged until each is worth a chapter and capped at CHAPTER_MAX. */
export function splitSentences(text) {
  const raw = (text.match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const sentence of raw) {
    const last = out.at(-1);
    if (last && last.length < CHAPTER_MIN_CHARS && out.length < CHAPTER_MAX) {
      out[out.length - 1] = `${last} ${sentence}`;
    } else if (out.length < CHAPTER_MAX) {
      out.push(sentence);
    } else {
      out[out.length - 1] = `${out.at(-1)} ${sentence}`;
    }
  }
  return out;
}

/** Linear resample. Good enough for speech; not an anti-aliased decimator. */
export function resample(samples, from, to) {
  const n = Math.round((samples.length / from) * to);
  const out = new Float32Array(n);
  const step = from / to;
  for (let i = 0; i < n; i++) {
    const at = i * step;
    const lo = Math.floor(at);
    const hi = Math.min(lo + 1, samples.length - 1);
    out[i] = samples[lo] + (samples[hi] - samples[lo]) * (at - lo);
  }
  return out;
}

function riff(format, rate, payload, fact) {
  const fmtSize = format === 7 ? 18 : 16;
  const factSize = fact ? 12 : 0;
  const head = Buffer.alloc(12 + 8 + fmtSize + factSize + 8);
  head.write('RIFF', 0);
  head.writeUInt32LE(head.length - 8 + payload.length, 4);
  head.write('WAVE', 8);
  head.write('fmt ', 12);
  head.writeUInt32LE(fmtSize, 16);
  head.writeUInt16LE(format, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(format === 7 ? rate : rate * 2, 28);
  head.writeUInt16LE(format === 7 ? 1 : 2, 32);
  head.writeUInt16LE(format === 7 ? 8 : 16, 34);
  let at = 36;
  if (format === 7) { head.writeUInt16LE(0, 36); at = 38; }
  if (fact) {
    head.write('fact', at);
    head.writeUInt32LE(4, at + 4);
    head.writeUInt32LE(fact, at + 8);
    at += 12;
  }
  head.write('data', at);
  head.writeUInt32LE(payload.length, at + 4);
  return Buffer.concat([head, payload]);
}

/** 16-bit PCM WAV around a Float32 buffer. */
export function encodeWav(samples, rate = PCM_RATE) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2);
  }
  return riff(1, rate, data, 0);
}

/** μ-law WAV. The default: half the bytes of PCM at the same rate, a quarter at ours. */
export function encodeMulawWav(samples, rate = RATE) {
  const data = mulawEncode(samples);
  return riff(7, rate, data, samples.length);
}

function chunks(buf) {
  if (buf.subarray(0, 4).toString() !== 'RIFF') throw new Error('not a RIFF file');
  if (buf.subarray(8, 12).toString() !== 'WAVE') throw new Error('not a WAVE file');
  const found = {};
  let at = 12;
  while (at + 8 <= buf.length) {
    const id = buf.subarray(at, at + 4).toString();
    const size = buf.readUInt32LE(at + 4);
    found[id] = buf.subarray(at + 8, at + 8 + size);
    at += 8 + size + (size % 2);
  }
  return found;
}

/** Read a WAV back. Accepts the μ-law we write and the PCM we used to. */
export function decodeWav(buf) {
  const c = chunks(buf);
  if (!c['fmt ']) throw new Error('no fmt chunk');
  if (!c.data) throw new Error('no data chunk');
  const format = c['fmt '].readUInt16LE(0);
  const channels = c['fmt '].readUInt16LE(2);
  const rate = c['fmt '].readUInt32LE(4);
  if (channels !== 1) throw new Error(`expected mono, got ${channels}`);
  if (format === 7) return { rate, codec: 'mulaw', samples: c.data.length, data: c.data };
  if (format === 1) {
    if (c['fmt '].readUInt16LE(14) !== 16) throw new Error('expected 16-bit');
    return { rate, codec: 'pcm', samples: c.data.length / 2, data: c.data };
  }
  throw new Error(`unsupported format ${format}`);
}

export function toFloat(buf) {
  const { codec, data } = decodeWav(buf);
  if (codec === 'mulaw') return mulawDecode(data);
  const out = new Float32Array(data.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = data.readInt16LE(i * 2) / 32767;
  return out;
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
export const secondsOf = (wav) => { const d = decodeWav(wav); return Number((d.samples / d.rate).toFixed(2)); };

const titleOf = (sentence) => {
  const words = sentence.split(/\s+/).slice(0, 8).join(' ');
  return words.length < sentence.length ? `${words}…` : words;
};

/** Render a script as contiguous chapters. Offsets are measured, never estimated. */
export function renderChapters(text, { pcm = false, rate = pcm ? PCM_RATE : RATE } = {}) {
  const sentences = splitSentences(text);
  if (!sentences.length) throw new Error('script has no sentences');

  const gap = Math.round(rate * 0.25); // quarter-second between chapters
  const parts = sentences.map((s) => resample(synthesise(s), SYNTH_RATE, rate));
  const chapters = [];
  let at = 0;
  for (let i = 0; i < parts.length; i++) {
    chapters.push({ at: Number((at / rate).toFixed(3)), title: titleOf(sentences[i]) });
    at += parts[i].length + gap;
  }

  const total = parts.reduce((n, p) => n + p.length + gap, 0);
  const joined = new Float32Array(total);
  let cursor = 0;
  for (const part of parts) {
    joined.set(part, cursor);
    cursor += part.length + gap;
  }

  const wav = pcm ? encodeWav(joined, rate) : encodeMulawWav(joined, rate);
  return { wav, chapters, seconds: Number((joined.length / rate).toFixed(2)) };
}

/** Render one script as a single blob. The chaptered path is `renderChapters`. */
export function renderScript(text, { pcm = false } = {}) {
  const raw = synthesise(text);
  return pcm
    ? encodeWav(resample(raw, SYNTH_RATE, PCM_RATE), PCM_RATE)
    : encodeMulawWav(resample(raw, SYNTH_RATE, RATE), RATE);
}

/** A cue sheet must be monotonic and inside the walk, or the voice drifts. */
export function assertCues(cues, durationS) {
  let last = -1;
  for (const cue of cues) {
    if (cue.at < last) throw new Error(`cue at ${cue.at}s goes backwards`);
    if (cue.at > durationS) throw new Error(`cue at ${cue.at}s is past ${durationS}s`);
    if (!cue.text) throw new Error(`cue at ${cue.at}s has no line`);
    last = cue.at;
  }
  return cues;
}

/** Captions for a walk, program-keyed, overridable, always complete. */
export function cuesFor(walk, overrides = new Map()) {
  const cues = captionsFor(walk, overrides);
  return assertCues(cues, walk.durationS);
}

export const loadOverrides = (file) =>
  existsSync(file) ? parseOverrides(readFileSync(file, 'utf8')) : new Map();
