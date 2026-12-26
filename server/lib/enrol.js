// Enrolment store behind the masterclass seat counter. The offer says
// "last 3 seats left", so three is the cap until ops raises it. Pass `file`
// and the records survive a restart — seats and certificate references are
// read back from disk on boot (P-26).

import { readJson, writeJson } from './fsjson.js';

const SEATS = 3;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function createStore({ seats = SEATS, file = null } = {}) {
  const records = new Map();
  for (const r of (file ? readJson(file, []) : []) ?? []) {
    if (r?.ref) records.set(r.ref, r);
  }
  let left = Math.max(0, seats - records.size);
  const persist = () => { if (file) writeJson(file, [...records.values()]); };

  return {
    seatInfo: () => ({ seats, taken: seats - left, left }),

    enrol({ name, email } = {}) {
      const n = String(name ?? '').trim();
      const e = String(email ?? '').trim().toLowerCase();
      if (n.length < 2) throw new Error('Name is required.');
      if (!EMAIL.test(e)) throw new Error('A valid email is required.');
      if (left <= 0) throw new Error('No seats left.');

      const ref = `AEF-${String(records.size + 1).padStart(4, '0')}`;
      const record = { ref, name: n, email: e, at: new Date().toISOString() };
      records.set(ref, record);
      left -= 1;
      persist();
      return record;
    },

    get: (ref) => records.get(String(ref)) || null
  };
}
