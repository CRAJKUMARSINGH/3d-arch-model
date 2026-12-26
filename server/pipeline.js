import { detect, buildIndex } from './lib/clash.js';
import { resolveIterative } from './lib/resolve.js';
import { takeoff } from './lib/boq.js';
import { sheets, boqSheet } from './lib/drawings.js';
import { levelsOf } from './lib/plan.js';
import { current as currentRev } from './lib/revisions.js';
import { nextId } from './lib/runs.js';
import { resetIds as resetInteriorIds } from './lib/interiors.js';
import { resetIds as resetElementIds, levelLabel } from './lib/model.js';
import { planner } from './agents/planner.js';
import { architecture } from './agents/architecture.js';
import { structural } from './agents/structural.js';
import { mep } from './agents/mep.js';

const AGENTS = [
  { key: 'archA', label: 'Architecture A', run: (plan, b) => architecture(plan, b.assign.archA, 'archA') },
  { key: 'archB', label: 'Architecture B', run: (plan, b) => architecture(plan, b.assign.archB, 'archB') },
  { key: 'strA', label: 'Structural A', run: (plan, b) => structural(plan, b.assign.strA, b.gridLines, 'strA') },
  { key: 'strB', label: 'Structural B', run: (plan, b) => structural(plan, b.assign.strB, b.gridLines, 'strB') },
  { key: 'mepA', label: 'MEP A — HVAC', run: (plan, b) => mep(plan, b.assign.mepA, 'mepA', 'hvac') },
  { key: 'mepB', label: 'MEP B — services', run: (plan, b) => mep(plan, b.assign.mepB, 'mepB', 'services') }
];

export async function runPipeline(plan, emit) {
  const started = Date.now();
  resetInteriorIds();
  resetElementIds();

  emit('planner:start', { rooms: plan.rooms.length });
  const brief = await planner(plan);
  emit('planner:done', { zones: brief.zones, grid: brief.gridLines, notes: brief.notes, source: brief.source, seed: brief.seed });

  const elements = [];
  const counts = {};

  await Promise.all(AGENTS.map(async (agent, i) => {
    await new Promise((r) => setTimeout(r, i * 40));
    emit('agent:start', { key: agent.key, label: agent.label });
    counts[agent.key] = 0;

    for await (const batch of agent.run(plan, brief)) {
      elements.push(...batch);
      counts[agent.key] += batch.length;
      emit('agent:elements', { key: agent.key, count: counts[agent.key], batch });
      await new Promise((r) => setTimeout(r, 8));
    }

    emit('agent:done', { key: agent.key, count: counts[agent.key] });
  }));

  elements.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  emit('merge', { elements: elements.length });

  const grid = buildIndex(elements);
  const clashes = detect(elements, { index: grid });
  emit('clash:found', {
    count: clashes.length,
    clashes,
    stats: { queries: grid.stats.queries, candidates: grid.stats.candidates, byPair: grid.stats.byPair }
  });

  const { passes, actions, exceptions, remaining, reverted } = resolveIterative(elements, plan, {
    onPass: (p) => emit('resolve:pass', p),
    index: grid
  });
  emit('clash:resolved', { actions, exceptions, remaining: remaining.length, passes });

  const multiplier = brief.rates?.multiplier ?? 1;
  const boq = takeoff(elements, { multiplier });
  const model = { elements, counts, brief, boq, plan };

  const drawings = [...sheets(model, plan, { open: remaining, revFor: currentRev }), boqSheet(boq, currentRev('Q-401'), plan.lang, levelLabel(levelsOf(plan)))];
  const rev = drawings.map((d) => d.rev ?? 'A').sort().pop() ?? 'A';
  const done = {
    id: nextId(plan.name ?? plan.source ?? plan.filename),
    seed: brief.seed,
    ms: Date.now() - started,
    elements: elements.length,
    clashes: clashes.length,
    resolved: clashes.length - remaining.length - reverted,
    open: remaining.length,
    reverted,
    exceptions,
    passes: passes.length,
    boqTotal: boq.total,
    rev,
    lang: plan.lang ?? 'en',
    sheets: drawings.map((d) => ({ no: d.no, name: d.name, title: d.title, rev: d.rev ?? 'A' })),
    detect: { queries: grid.stats.queries, candidates: grid.stats.candidates, byPair: grid.stats.byPair },
    model,
    clashesList: clashes,
    actions,
    boq,
    drawings
  };

  emit('done', done);
  return model;
}
