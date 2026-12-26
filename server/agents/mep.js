import { makeElement, DISC, CEIL_H, GRID, levelElevation } from '../lib/model.js';
import { routeAabb } from '../lib/route.js';

export async function* mep(plan, roomIds, tag, role) {
  const rooms = plan.rooms.filter((r) => roomIds.includes(r.id));
  const batch = [];

  for (const room of rooms) {
    const { x, y, w, d } = room.bbox;
    const lv = room.level ?? 0;
    const z0 = levelElevation(lv);

    if (role === 'hvac') {
      const runs = Math.max(1, Math.round(d / 6000));
      const flowLs = Math.round(((w * d) / 1e6) * 10 / runs);
      for (let i = 0; i < runs; i++) {
        const cy = y + ((i + 0.5) * d) / runs;
        const route = [
          { x: x + 300, y: cy, z: z0 + CEIL_H + 150 },
          { x: x + 300 + (w - 600), y: cy, z: z0 + CEIL_H + 150 }
        ];
        const profile = { w: 0, d: 600, h: 300 };
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'duct', level: lv,
          route, profile, aabb: routeAabb(route, profile),
          meta: { room: room.id, agent: tag, system: 'supply air', flow: flowLs }
        }));
      }
      if (room.program === 'retail' || room.program === 'atrium') {
        for (let sx = x + 2000; sx < x + w - 1000; sx += GRID) {
          batch.push(makeElement({
            discipline: DISC.MEP, type: 'sprinkler', level: lv,
            aabb: { x: sx, y: y + d / 2 - 75, z: z0 + CEIL_H + 320, w: 150, d: 150, h: 150 },
            meta: { room: room.id, agent: tag, system: 'wet riser branch' }
          }));
        }
      }
    } else {
      if (room.program === 'wet' || room.program === 'plant') {
        const route = [
          { x: x + w / 2, y: y + 300, z: z0 + CEIL_H - 120 },
          { x: x + w / 2, y: y + 300 + Math.max(200, d - 600), z: z0 + CEIL_H - 120 }
        ];
        const profile = { w: 160, d: 0, h: 160 };
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'pipe', level: lv,
          route, profile, aabb: routeAabb(route, profile),
          meta: { room: room.id, agent: tag, system: 'soil stack' }
        }));
      }
      const circuits = Math.max(1, Math.round(w / 4000));
      for (let i = 0; i < circuits; i++) {
        const cy = y + ((i + 0.5) * d) / circuits;
        const route = [
          { x: x + 150, y: cy, z: z0 + CEIL_H + 240 },
          { x: x + 150 + (w - 300), y: cy, z: z0 + CEIL_H + 240 }
        ];
        const profile = { w: 0, d: 80, h: 80 };
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'conduit', level: lv,
          route, profile, aabb: routeAabb(route, profile),
          meta: { room: room.id, agent: tag, system: 'lighting circuit' }
        }));
      }
    }

    if (batch.length >= 8) yield batch.splice(0);
  }

  if (batch.length) yield batch;
}
