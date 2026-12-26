// Per-lesson audio position. Kept out of the module progress JSON so a locked lesson
// cannot mark itself complete; the two are merged only on export.

const KEY = 'aecforge:audio';
const RESUME_MIN = 5;      // seconds before resuming is worth offering
const RESUME_MAX = 0.92;   // past this, start over

export const resumeDecision = (saved, seconds) => {
  if (!saved || saved.done) return null;
  if (saved.at < RESUME_MIN) return null;
  if (saved.at / seconds > RESUME_MAX) return 'restart';
  return 'resume';
};

export function makeStore(storage) {
  const readAll = () => {
    try { return JSON.parse(storage.getItem(KEY) ?? '{}'); } catch { return {}; }
  };
  const writeAll = (all) => {
    try { storage.setItem(KEY, JSON.stringify(all)); } catch { /* quota; progress is not load-bearing */ }
  };

  return {
    read: (slug, sha) => {
      const entry = readAll()[slug];
      return entry && entry.sha === sha ? entry : null;
    },
    write: (slug, sha, at, done = false) => {
      const all = readAll();
      all[slug] = { sha, at: Number(at.toFixed(1)), done };
      writeAll(all);
    },
    clear: (slug) => { const all = readAll(); delete all[slug]; writeAll(all); },
    all: readAll,
    merge: (into) => ({ ...into, audio: readAll() })
  };
}

/** What a key does. Pure, so it is testable without a DOM. */
export function keyAction(key, { chapters = 0 } = {}) {
  if (key === ' ' || key === 'k') return { type: 'toggle' };
  if (key === 'ArrowRight') return { type: 'skip', value: 5 };
  if (key === 'ArrowLeft') return { type: 'skip', value: -5 };
  if (key === ']' && chapters) return { type: 'chapter', value: 1 };
  if (key === '[' && chapters) return { type: 'chapter', value: -1 };
  if (key === 'Home') return { type: 'start' };
  if (key === 'End') return { type: 'end' };
  return null;
}

/** Index of the chapter covering a time, or -1. */
export function chapterAt(chapters, t) {
  for (let i = chapters.length - 1; i >= 0; i--) if (t >= chapters[i].at) return i;
  return -1;
}
