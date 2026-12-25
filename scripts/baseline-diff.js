import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { compareAll } from './compare.js';
import { BASELINE_PATH } from './thresholds.js';

const NUMERIC = new Set(['elements', 'clashes', 'resolved', 'open', 'exceptions', 'boqTotal', 'ms']);
const update = process.argv.includes('--update');

const load = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {});
const baseline = load(BASELINE_PATH);
const current = Object.fromEntries((await compareAll()).map((r) => [r.id, r]));

const ids = [...new Set([...Object.keys(baseline), ...Object.keys(current)])].sort();
const rows = [];

for (const id of ids) {
  const b = baseline[id] || {};
  const c = current[id] || {};
  for (const key of NUMERIC) {
    if (!(key in b) && !(key in c)) continue;
    const from = b[key] ?? 0;
    const to = c[key] ?? 0;
    if (from === to) continue;
    const delta = to - from;
    const pct = from === 0 ? null : (delta / from) * 100;
    rows.push({ id, key, from, to, delta, pct });
  }
}

if (!rows.length) {
  console.log('baseline unchanged');
  process.exit(0);
}

const width = Math.max(...rows.map((r) => r.id.length), 7);
console.log(`${'fixture'.padEnd(width)}  metric      baseline      current        delta`);
console.log('-'.repeat(width + 44));

for (const r of rows) {
  const pct = r.pct === null ? '' : ` (${r.pct > 0 ? '+' : ''}${r.pct.toFixed(1)}%)`;
  const flag = r.key === 'exceptions' || r.key === 'open' ? (r.delta > 0 ? ' !' : ' +') : '';
  console.log(
    `${r.id.padEnd(width)}  ${r.key.padEnd(10)}  ${String(r.from).padStart(9)}  ${String(r.to).padStart(9)}  ${(r.delta > 0 ? '+' : '') + r.delta}${pct}${flag}`
  );
}

const worse = rows.filter((r) => (r.key === 'exceptions' || r.key === 'open') && r.delta > 0);
console.log(`\n${rows.length} changed metric(s), ${worse.length} regression(s) in open clashes or exceptions.`);

if (!update) {
  console.log('run `npm run baseline:diff -- --update` to accept.');
  process.exit(worse.length ? 1 : 0);
}

writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
console.log(`baseline written for ${Object.keys(current).length} fixture(s).`);
