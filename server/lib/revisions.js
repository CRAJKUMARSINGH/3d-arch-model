// Sheet revision register. A sheet starts at revision A; reissuing it bumps the
// revision and keeps the copy it superseded, so an issue set can be traced back
// to what it replaced.
const store = new Map();

const stamp = () => new Date().toISOString().slice(0, 10);

// 1 -> A, 26 -> Z, 27 -> AA — an issue letter, never a number.
const label = (n) => {
  let s = '';
  let v = n;
  while (v > 0) {
    v--;
    s = String.fromCharCode(65 + (v % 26)) + s;
    v = Math.floor(v / 26);
  }
  return s;
};

export const current = (no) => store.get(no)?.rev ?? label(1);

export function issue(no, { title = '', date = stamp() } = {}) {
  const prev = store.get(no);
  const rev = prev ? label(prev.n + 1) : label(1);
  const superseded = prev ? [...prev.superseded, { rev: prev.rev, title: prev.title, date: prev.date }] : [];
  store.set(no, { rev, n: prev ? prev.n + 1 : 1, title, date, superseded });
  return { rev, superseded };
}

export const history = (no) => store.get(no)?.superseded ?? [];

export const reset = () => store.clear();
