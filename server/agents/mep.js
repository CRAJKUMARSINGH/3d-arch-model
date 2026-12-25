import { makeElement, DISC, CEIL_H, GRID } from '../lib/model.js';

export async function* mep(plan, roomIds, tag, role) {
  const rooms = plan.rooms.filter((r) => roomIds.includes(r.id));
  const batch = [];

  for (const room of rooms) {
    const { x, y, w, d } = room.bbox;

    if (role === 'hvac') {
      const runs = Math.max(1, Math.round(d / 6000));
      for (let i = 0; i < runs; i++) {
        const cy = y + ((i + 0.5) * d) / runs;
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'duct',
          aabb: { x: x + 300, y: cy - 300, z: CEIL_H, w: w - 600, d: 600, h: 300 },
          meta: { room: room.id, agent: tag, system: 'supply air' }
        }));
      }
      if (room.program === 'retail' || room.program === 'atrium') {
        for (let sx = x + 2000; sx < x + w - 1000; sx += GRID) {
          batch.push(makeElement({
            discipline: DISC.MEP, type: 'sprinkler',
            aabb: { x: sx, y: y + d / 2 - 75, z: CEIL_H + 320, w: 150, d: 150, h: 150 },
            meta: { room: room.id, agent: tag, system: 'wet riser branch' }
          }));
        }
      }
    } else {
      if (room.program === 'wet' || room.program === 'plant') {
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'pipe',
          aabb: { x: x + w / 2 - 80, y: y + 300, z: CEIL_H - 200, w: 160, d: Math.max(200, d - 600), h: 160 },
          meta: { room: room.id, agent: tag, system: 'soil stack' }
        }));
      }
      const circuits = Math.max(1, Math.round(w / 4000));
      for (let i = 0; i < circuits; i++) {
        const cy = y + ((i + 0.5) * d) / circuits;
        batch.push(makeElement({
          discipline: DISC.MEP, type: 'conduit',
          aabb: { x: x + 150, y: cy - 40, z: CEIL_H + 200, w: w - 300, d: 80, h: 80 },
          meta: { room: room.id, agent: tag, system: 'lighting circuit' }
        }));
      }
    }

    if (batch.length >= 8) yield batch.splice(0);
  }

  if (batch.length) yield batch;
}
