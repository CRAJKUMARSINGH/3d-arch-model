import { overlaps, centroid } from './model.js';
import { GridIndex } from './index.js';

const HARD = new Set(['duct', 'pipe', 'conduit', 'sprinkler']);
const SOLID = new Set(['wall', 'partition', 'column', 'beam', 'slab']);

export const isSolid = (e) => SOLID.has(e.type);
export const isService = (e) => HARD.has(e.type);

export function buildIndex(elements) {
  const grid = new GridIndex();
  for (const e of elements) if (isSolid(e)) grid.insert(e);
  return grid;
}

export function detect(elements, { tolerance = 25, index } = {}) {
  const grid = index ?? buildIndex(elements);
  const clashes = [];

  for (const svc of elements.filter(isService)) {
    for (const solid of grid.query(svc.aabb, isSolid)) {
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
