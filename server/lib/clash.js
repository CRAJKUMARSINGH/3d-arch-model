import { overlaps, centroid } from './model.js';
import { GridIndex } from './index.js';

const HARD = new Set(['duct', 'pipe', 'conduit', 'sprinkler']);
const SOLID = new Set(['wall', 'partition', 'column', 'beam', 'slab']);

export const isSolid = (e) => SOLID.has(e.type);
export const isService = (e) => HARD.has(e.type);

// Elements carry agent tags as their discipline (archA, strB, mepA…). Buckets
// key on the discipline family so every agent of one discipline shares a grid
// instead of fragmenting the index.
export const family = (discipline) => {
  const s = String(discipline ?? '').toUpperCase();
  if (s.startsWith('ARCH')) return 'ARCH';
  if (s.startsWith('STR')) return 'STR';
  if (s.startsWith('MEP')) return 'MEP';
  return s || 'OTHER';
};

// One grid per host-discipline family. A service only queries the buckets it
// can clash with, so a same-discipline host is never a candidate at all and
// the candidate count in `stats` is attributable to a discipline pair.
export class PairIndex {
  constructor(cell) {
    this.cell = cell;
    this.grids = new Map();
    this.stats = { inserts: 0, queries: 0, candidates: 0, byPair: {} };
  }

  gridFor(discipline) {
    const key = family(discipline);
    let grid = this.grids.get(key);
    if (!grid) {
      grid = new GridIndex(this.cell);
      this.grids.set(key, grid);
    }
    return grid;
  }

  insert(el) {
    this.gridFor(el.discipline).insert(el);
    this.stats.inserts++;
  }

  remove(el) {
    this.grids.get(family(el.discipline))?.remove(el);
  }

  refresh(el) {
    const grid = this.grids.get(family(el.discipline));
    if (grid) grid.refresh(el);
    else this.insert(el);
  }

  query(aabb, filter, skipDiscipline) {
    this.stats.queries++;
    const skip = family(skipDiscipline);
    const out = new Set();

    for (const [key, grid] of this.grids) {
      if (key === skip) continue;
      for (const el of grid.query(aabb, filter)) {
        out.add(el);
        const pair = `${skip}>${key}`;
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
    const svcLevel = svc.level ?? 0;
    for (const solid of grid.query(svc.aabb, isSolid, svc.discipline)) {
      if (solid.discipline === svc.discipline) continue;
      // Coordination is per storey: a service never clashes with a host on
      // another level, so a duct cannot pick up a column through the slab.
      if ((solid.level ?? 0) !== svcLevel) continue;
      if (!overlaps(svc.aabb, solid.aabb, tolerance)) continue;

      const c = centroid(svc.aabb);
      clashes.push({
        id: `C-${clashes.length + 1}`,
        service: svc.id,
        host: solid.id,
        serviceType: svc.type,
        hostType: solid.type,
        level: svcLevel,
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
