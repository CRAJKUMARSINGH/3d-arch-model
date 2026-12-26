import { overlaps, centroid } from './model.js';
import { GridIndex } from './index.js';

const HARD = new Set(['duct', 'pipe', 'conduit', 'sprinkler']);
const SOLID = new Set(['wall', 'partition', 'column', 'beam', 'slab']);

export const isSolid = (e) => SOLID.has(e.type);
export const isService = (e) => HARD.has(e.type);

// One grid per host discipline. A service only queries the buckets it can
// clash with, so a same-discipline host is never a candidate at all and the
// candidate count in `stats` is attributable to a discipline pair.
export class PairIndex {
  constructor(cell) {
    this.cell = cell;
    this.grids = new Map();
    this.stats = { inserts: 0, queries: 0, candidates: 0, byPair: {} };
  }

  gridFor(discipline) {
    let grid = this.grids.get(discipline);
    if (!grid) {
      grid = new GridIndex(this.cell);
      this.grids.set(discipline, grid);
    }
    return grid;
  }

  insert(el) {
    this.gridFor(el.discipline).insert(el);
    this.stats.inserts++;
  }

  remove(el) {
    this.grids.get(el.discipline)?.remove(el);
  }

  refresh(el) {
    const grid = this.grids.get(el.discipline);
    if (grid) grid.refresh(el);
    else this.insert(el);
  }

  query(aabb, filter, skipDiscipline) {
    this.stats.queries++;
    const out = new Set();

    for (const [discipline, grid] of this.grids) {
      if (discipline === skipDiscipline) continue;
      for (const el of grid.query(aabb, filter)) {
        out.add(el);
        const pair = `${skipDiscipline ?? 'any'}>${discipline}`;
        this.stats.byPair[pair] = (this.stats.byPair[pair] || 0) + 1;
        this.stats.candidates++;
      }
    }
    return out;
  }
}

export function buildIndex(elements) {
  const index = new PairIndex();
  for (const e of elements) if (isSolid(e)) index.insert(e);
  return index;
}

export function detect(elements, { tolerance = 25, index } = {}) {
  const grid = index ?? buildIndex(elements);
  const clashes = [];

  for (const svc of elements.filter(isService)) {
    for (const solid of grid.query(svc.aabb, isSolid, svc.discipline)) {
      if (solid.discipline === svc.discipline) continue;
      if (!overlaps(svc.aabb, solid.aabb, tolerance)) continue;

      const c = centroid(svc.aabb);
      clashes.push({
        id: `C-${clashes.length + 1}`,
        service: svc.id,
        host: solid.id,
        serviceType: svc.type,
        hostType: solid.type,
        at: { x: Math.round(c.x), y: Math.round(c.y), z: Math.round(c.z) },
        severity: solid.type === 'beam' || solid.type === 'column' ? 'hard' : 'soft',
        depth: Math.round(
          Math.min(svc.aabb.z + svc.aabb.h, solid.aabb.z + solid.aabb.h) - Math.max(svc.aabb.z, solid.aabb.z)
        )
      });
    }
  }

  return clashes.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}
