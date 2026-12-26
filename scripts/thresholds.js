import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { describe } from './git.js';

export const BASELINE_PATH = new URL('../compare.baseline.json', import.meta.url);
const file = () => process.env.COMPARE_BASELINE || BASELINE_PATH;
export const tolerance = () => Number(process.env.COMPARE_TOLERANCE || 0);

export const BASELINE_BRANCH = 'main';

// The baseline is the whole pipeline's shared measure. A feature branch that
// moved it would hand every other branch its own optimism, so only main may
// accept a new one. An explicit override exists for local recovery runs.
export function assertBaselineWritable(branch = describe().branch, override = process.env.COMPARE_ALLOW_BASELINE) {
  const allowed = branch === BASELINE_BRANCH || branch === 'nogit' || Boolean(override);
  if (!allowed) {
    throw new Error(`compare.baseline.json may only be accepted on '${BASELINE_BRANCH}' (currently on '${branch}'); set COMPARE_ALLOW_BASELINE=1 to override`);
  }
  return true;
}

const DEFAULT_RATE = 5;
export const raiseShare = 0.25;

export function loadBaseline() {
  const f = file();
  if (!existsSync(f)) return null;
  return JSON.parse(readFileSync(f, 'utf8'));
}

export function saveBaseline(rows) {
  const data = Object.fromEntries(rows.map((r) => [r.id, {
    exceptions: r.exceptions,
    open: r.open,
    openRate: +(r.clashes ? (r.open / r.clashes) * 100 : 0).toFixed(2),
    candidates: r.candidates ?? null
  }]));
  writeFileSync(file(), JSON.stringify(data, null, 2) + '\n');
  return data;
}

export function check(rows, baseline, tol = 0) {
  if (!baseline) return { checked: false, breaches: [] };
  const breaches = [];

  for (const r of rows) {
    const b = baseline[r.id];
    if (!b) continue;

    for (const metric of ['exceptions', 'open']) {
      const limit = b[metric] + tol;
      if (r[metric] > limit) breaches.push({ id: r.id, metric, value: r[metric], limit, over: r[metric] - limit });
    }

    const rate = r.clashes ? +((r.open / r.clashes) * 100).toFixed(2) : 0;
    const rateLimit = (b.openRate ?? DEFAULT_RATE) + tol;
    if (rate > rateLimit) {
      breaches.push({ id: r.id, metric: 'openRate', value: rate, limit: +rateLimit.toFixed(2), over: +(rate - rateLimit).toFixed(2) });
    }

    // The mall-scale candidate budget: detection must not degrade into a
    // scan of every host on the plate.
    if (b.candidates != null && r.candidates != null && r.candidates > b.candidates + tol) {
      breaches.push({ id: r.id, metric: 'candidates', value: r.candidates, limit: b.candidates + tol, over: r.candidates - b.candidates });
    }

    if (r.raiseWarn) {
      breaches.push({ id: r.id, metric: 'raiseShare', value: +r.raiseShare.toFixed(4), limit: raiseShare, over: +(r.raiseShare - raiseShare).toFixed(4) });
    }
    if (r.noVoid > 0 && r.raises > 0 && r.voided === 0) {
      breaches.push({ id: r.id, metric: 'voidMap', value: r.raises, limit: 0, over: r.raises });
    }
  }

  return { checked: true, breaches };
}
