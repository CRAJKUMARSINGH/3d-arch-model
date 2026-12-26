import { pathToFileURL } from 'node:url';
import { list, get } from '../server/lib/fixtures/index.js';
import { runPipeline } from '../server/pipeline.js';
import { loadBaseline, saveBaseline, check, tolerance, assertBaselineWritable } from './thresholds.js';
import { append } from './history.js';
import { describe } from './git.js';

const voidStats = (plan) => ({
  rooms: plan.rooms.length,
  voided: plan.rooms.filter((r) => r.void > 0).length
});const RAISE_WARN = 0.25;

const signed = (n) => (n > 0 ? `+${n}` : String(n));

export async function compareAll(ids = list().map((f) => f.id)) {
  const rows = [];

  for (const id of ids) {
    const plan = get(id);
    if (!plan) throw new Error(`unknown fixture ${id}`);

    let done = null;
    await runPipeline(plan, (type, data) => { if (type === 'done') done = data; });
    if (!done) throw new Error(`${id} produced no result`);

    const { rooms, voided, candidates, detectQueries } = voidStats(plan);
    const raises = done.actions.filter((a) => a.action === 'raise-into-void').length;

    const row = {
      id, label: plan.name, multiplier: done.boq.multiplier,
      elements: done.elements, clashes: done.clashes, resolved: done.resolved,
      open: done.open, reverted: done.reverted, exceptions: done.exceptions.length, passes: done.passes,
      total: done.boq.total, ms: done.ms,
      commit: describe()
    };

    row.rooms = rooms;
    row.voided = voided;
    row.noVoid = rooms - voided;
    row.candidates = candidates;
    row.detectQueries = detectQueries;
    row.raises = raises;
    row.raiseShare = done.clashes ? raises / done.clashes : 0;
    row.raiseWarn = row.raiseShare > RAISE_WARN;

    rows.push(row);
  }

  const base = rows[0];
  for (const r of rows) {
    r.deltaExceptions = r.exceptions - base.exceptions;
    r.deltaOpen = r.open - base.open;
    r.deltaTotal = +(r.total - base.total).toFixed(2);
  }

  return rows;
}

function print(rows, result) {
  const pad = (s, n) => String(s).padEnd(n);
  const num = (s, n) => String(s).padStart(n);

  console.log(`${pad('fixture', 26)}${num('clash', 7)}${num('fixed', 7)}${num('open', 6)}${num('open%', 7)}${num('exc', 6)}${num('Δexc', 7)}${num('total', 12)}`);
  for (const r of rows) {
    const rate = r.clashes ? (r.open / r.clashes) * 100 : 0;
    console.log(
      pad(r.id, 26) + num(r.clashes, 7) + num(r.resolved, 7) + num(r.open, 6) +
      num(rate.toFixed(1), 7) + num(r.exceptions, 6) + num(signed(r.deltaExceptions), 7) + num(r.total.toFixed(2), 12)
    );
  }

  if (!result.checked) {
    console.log('\nno baseline — run `npm run compare:update` to record one');
    return;
  }
  if (!result.breaches.length) {
    console.log(`\nwithin baseline (tolerance ${tolerance()})`);
    return;
  }
  console.log(`\n${result.breaches.length} regression(s) against baseline:`);
  for (const b of result.breaches) {
    console.log(`  ${b.id} ${b.metric}: ${b.value} vs limit ${b.limit} (${signed(b.over)})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const rows = await compareAll(args.length ? args : undefined);

  if (process.argv.includes('--history')) append(rows);

  if (process.argv.includes('--update')) {
    assertBaselineWritable();
    saveBaseline(rows);
    print(rows, { checked: false });
    console.log('\nbaseline updated');
  } else if (process.argv.includes('--json')) {
    const result = check(rows, loadBaseline(), tolerance());
    console.log(JSON.stringify({ rows, ...result }, null, 2));
    if (result.breaches.length) process.exitCode = 1;
  } else {
    const result = check(rows, loadBaseline(), tolerance());
    print(rows, result);
    if (result.breaches.length) process.exitCode = 1;
  }
}
