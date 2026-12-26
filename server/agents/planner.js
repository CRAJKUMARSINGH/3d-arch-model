import { GRID } from '../lib/model.js';
import { planBrief } from '../lib/llm.js';

const hasGrid = (g) =>
  Array.isArray(g) ? g.length > 0 : Boolean(g && ((g.x && g.x.length) || (g.y && g.y.length)));

function gridLinesFor(plan) {
  if (Array.isArray(plan.gridLines) && plan.gridLines.length) {
    return { x: plan.gridLines, y: plan.gridLines };
  }
  if (plan.gridLines && (plan.gridLines.x?.length || plan.gridLines.y?.length)) {
    return { x: plan.gridLines.x ?? [], y: plan.gridLines.y ?? [] };
  }

  const g = { x: [], y: [] };
  for (let x = Math.ceil(plan.bbox.x / GRID) * GRID; x <= plan.bbox.x + plan.bbox.w; x += GRID) g.x.push(x);
  for (let y = Math.ceil(plan.bbox.y / GRID) * GRID; y <= plan.bbox.y + plan.bbox.d; y += GRID) g.y.push(y);
  return g;
}

const box = (r) => r.bbox ?? { x: r.x, y: r.y, w: r.w, d: r.d };

function planSeed(plan) {
  const key = JSON.stringify({
    bbox: plan.bbox,
    rooms: (plan.rooms || []).map((r) => ({ id: r.id, program: r.program, poly: r.poly, holes: r.holes })),
    grid: plan.gridLines ?? null
  });
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function planner(plan) {
  const brief = await planBrief(plan);

  const zones = {};
  for (const room of plan.rooms) (zones[room.program] ||= []).push(room.id);

  const midX = plan.bbox.x + plan.bbox.w / 2;

  const archA = plan.rooms.filter((r) => ['retail', 'atrium'].includes(r.program)).map((r) => r.id);
  const archB = plan.rooms.filter((r) => !archA.includes(r.id)).map((r) => r.id);

  const strA = plan.rooms.filter((r) => {
    const b = box(r);
    return b.x + b.w / 2 < midX;
  }).map((r) => r.id);
  const strB = plan.rooms.filter((r) => !strA.includes(r.id)).map((r) => r.id);

  const mepA = plan.rooms.filter((r) => ['retail', 'circulation', 'atrium'].includes(r.program)).map((r) => r.id);
  const mepB = plan.rooms.filter((r) => ['wet', 'plant', 'boh'].includes(r.program)).map((r) => r.id);

  return {
    zones,
    gridLines: gridLinesFor(plan),
    seed: plan.seed ?? planSeed(plan),
    assign: { archA, archB, strA, strB, mepA, mepB },
    notes: plan.notes ?? brief.notes,
    rates: plan.rates ?? brief.rates,
    source: plan.notes || hasGrid(plan.gridLines) ? 'fixture' : brief.source
  };
}
