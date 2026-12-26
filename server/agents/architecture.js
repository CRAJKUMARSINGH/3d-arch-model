import { wall, makeElement, DISC, WALL_T, PART_T, CEIL_H, levelElevation } from '../lib/model.js';
import * as G from '../lib/geom.js';
import { interiors } from '../lib/interiors.js';

function edgesOf(poly, holes = [], isPerimeter) {
  const runs = [];

  const pushRun = (ring) => {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (G.dist(a, b) > 150) runs.push({ a, b, perimeter: isPerimeter });
    }
  };

  pushRun(poly);
  for (const hole of holes) pushRun(hole);

  const merged = [];
  for (const run of runs) {
    const prev = merged[merged.length - 1];
    if (prev && prev.perimeter === run.perimeter && G.dist(prev.b, run.a) < 1) {
      const u = { x: prev.b.x - prev.a.x, y: prev.b.y - prev.a.y };
      const v = { x: run.b.x - run.a.x, y: run.b.y - run.a.y };
      const cross = u.x * v.y - u.y * v.x;
      const dot = u.x * v.x + u.y * v.y;
      if (Math.abs(cross) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1) < 0.02 && dot > 0) {
        prev.b = run.b;
        continue;
      }
    }
    merged.push({ ...run });
  }
  return merged;
}

export async function* architecture(plan, roomIds, tag) {
  const rooms = plan.rooms.filter((r) => roomIds.includes(r.id));
  const seen = new Set();
  const batch = [];

  for (const room of rooms) {
    const lv = room.level ?? 0;
    const z0 = levelElevation(lv);

    const onPerimeter = (a) =>
      a.x <= plan.bbox.x + 1 || a.y <= plan.bbox.y + 1 ||
      a.x >= plan.bbox.x + plan.bbox.w - 1 || a.y >= plan.bbox.y + plan.bbox.d - 1;

    for (const run of edgesOf(room.poly, room.holes)) {
      const key = `${lv}:${G.segKey(run.a, run.b)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const external = onPerimeter(run.a) && onPerimeter(run.b);
      const type = external ? 'wall' : 'partition';
      batch.push(wall(DISC.ARCH, type, run.a.x, run.a.y, run.b.x, run.b.y, external ? WALL_T : PART_T, z0, 3300, {
        room: room.id,
        agent: tag,
        external
      }, lv));
    }

    const south = room.bbox.y + room.bbox.d - 100;

    if (room.program === 'retail') {
      batch.push(makeElement({
        discipline: DISC.ARCH, type: 'storefront', level: lv,
        aabb: { x: room.bbox.x + 200, y: south, z: z0, w: room.bbox.w - 400, d: 120, h: 3300 },
        meta: { room: room.id, agent: tag, system: 'glazed frontage' }
      }));
      batch.push(makeElement({
        discipline: DISC.ARCH, type: 'door', level: lv,
        aabb: { x: G.centroid(room.poly).x - 500, y: south, z: z0, w: 1000, d: 120, h: 2100 },
        meta: { room: room.id, agent: tag, swing: 'out' }
      }));
    }

    batch.push(makeElement({
      discipline: DISC.ARCH, type: 'ceiling', level: lv,
      aabb: { x: room.bbox.x + 50, y: room.bbox.y + 50, z: z0 + CEIL_H, w: room.bbox.w - 100, d: room.bbox.d - 100, h: 20 },
      meta: { room: room.id, agent: tag, system: 'suspended grid' }
    }));
    batch.push(makeElement({
      discipline: DISC.FFE, type: 'finish', level: lv,
      aabb: { x: room.bbox.x + 20, y: room.bbox.y + 20, z: z0, w: room.bbox.w - 40, d: room.bbox.d - 40, h: 10 },
      meta: { room: room.id, agent: tag, system: room.program === 'wet' ? 'ceramic' : 'LVT' }
    }));

    if (batch.length >= 8) yield batch.splice(0);
  }

  for (const el of interiors(plan, tag, roomIds)) {
    batch.push(el);
    if (batch.length >= 8) yield batch.splice(0);
  }

  if (batch.length) yield batch;
}
