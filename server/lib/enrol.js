// In-memory enrolment store behind the masterclass seat counter. The offer
// says "last 3 seats left", so three is the cap until ops raises it.

const SEATS = 3;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function createStore({ seats = SEATS } = {}) {
  const records = new Map();
  let left = seats;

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
      return record;
    },

    get: (ref) => records.get(String(ref)) || null
  };
}
