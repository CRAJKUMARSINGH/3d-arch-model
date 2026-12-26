// Learner progress behind an enrolment reference: which modules a learner has
// finished and where they left each lesson's audio. Enrolment already survives a
// restart (enrol.js); this is the same JSON-on-disk idea for what the learner did
// after enrolling, so a reload or a restart does not lose their place.
//
// A reference the server has never seen reads as the empty record rather than a
// 404: the learner surface asks "what have I done?" before anything is on disk.

import { readJson, writeJson } from './fsjson.js';

const empty = () => ({ completed: [], audioPos: {}, lastSeen: null });

export function createProgressStore({ file = null } = {}) {
  const all = (file ? readJson(file, {}) : {}) ?? {};
  const persist = () => { if (file) writeJson(file, all); };
  const slot = (ref) => (all[ref] ??= empty());

  return {
    // Read-only: an unknown reference returns the empty record without creating one.
    get: (ref) => structuredClone(all[String(ref)] ?? empty()),

    complete(ref, lessonId) {
      const p = slot(String(ref));
      const id = String(lessonId ?? '');
      if (id && !p.completed.includes(id)) p.completed.push(id);
      p.lastSeen = new Date().toISOString();
      persist();
      return structuredClone(p);
    },

    setAudioPos(ref, lessonId, seconds) {
      const p = slot(String(ref));
      const id = String(lessonId ?? '');
      const s = Number(seconds);
      if (id && Number.isFinite(s) && s >= 0) p.audioPos[id] = s;
      p.lastSeen = new Date().toISOString();
      persist();
      return structuredClone(p);
    },

    // Quiz scores keyed by module ("01"…"06"); a re-take replaces the old score
    // only when the new one is higher, so progress never regresses.
    quiz(ref, module, score) {
      const p = slot(String(ref));
      const mod = String(module ?? '');
      const s = Number(score);
      if (!mod || !Number.isFinite(s)) return structuredClone(p);
      p.quizzes ??= {};
      p.quizzes[mod] = Math.max(p.quizzes[mod] ?? 0, Math.min(1, s));
      p.lastSeen = new Date().toISOString();
      persist();
      return structuredClone(p);
    }
  };
}
