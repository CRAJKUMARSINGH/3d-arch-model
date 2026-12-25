import { makeElement, DISC, COL_SQ, SLAB_T, LEVEL_H } from '../lib/model.js';

export async function* structural(plan, roomIds, gridLines, tag) {
  const rooms = plan.rooms.filter((r) => roomIds.includes(r.id));
  const batch = [];
  const xLines = gridLines?.x ?? [];
  const yLines = gridLines?.y ?? [];

  for (const room of rooms) {
    const { x, y, w, d } = room.bbox;

    batch.push(makeElement({
      discipline: DISC.STR, type: 'slab',
      aabb: { x, y, z: LEVEL_H, w, d, h: SLAB_T },
      meta: { room: room.id, agent: tag, system: 'post-tension' }
    }));

    for (const gx of xLines) {
      if (gx <= x + 400 || gx >= x + w - 400) continue;
      batch.push(makeElement({
        discipline: DISC.STR, type: 'column',
        aabb: { x: gx - COL_SQ / 2, y: y + d / 2 - COL_SQ / 2, z: 0, w: COL_SQ, d: COL_SQ, h: LEVEL_H },
        meta: { room: room.id, agent: tag, system: 'RC column' }
      }));
      break;
    }

    for (const gy of yLines) {
      if (gy <= y || gy >= y + d) continue;
      batch.push(makeElement({
        discipline: DISC.STR, type: 'beam',
        aabb: { x, y: gy - 150, z: LEVEL_H - 600, w, d: 300, h: 600 },
        meta: { room: room.id, agent: tag, system: 'RC beam' }
      }));
    }

    if (batch.length >= 8) yield batch.splice(0);
  }

  if (batch.length) yield batch;
}
