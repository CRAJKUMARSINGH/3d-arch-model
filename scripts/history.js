import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';

const file = () => process.env.COMPARE_HISTORY || new URL('../compare-history.json', import.meta.url);
const MAX = 200;

export function append(rows) {
  const lines = rows.map((r) => JSON.stringify({ at: new Date().toISOString(), ...r })).join('\n') + '\n';
  appendFileSync(file(), lines);
  prune();
}

export function read(limit = MAX) {
  const f = file();
  if (!existsSync(f)) return {};

  const all = readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const grouped = {};
  for (const r of all) (grouped[r.id] ||= []).push(r);
  for (const id of Object.keys(grouped)) grouped[id] = grouped[id].slice(-limit);
  return grouped;
}

export function prune(limit = MAX) {
  const grouped = read(limit);
  const out = Object.values(grouped).flat().sort((a, b) => a.at.localeCompare(b.at));
  writeFileSync(file(), out.map((r) => JSON.stringify(r)).join('\n') + (out.length ? '\n' : ''));
}
