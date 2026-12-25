import { PROGRAM_DOOR } from './model.js';

const STRIP = 900;
const WALL_T = 100;
const MAX_ITEMS = 40;

const KITS = {
  office: [{ kind: 'desk', w: 1400, d: 700, h: 750, gapX: 600, gapY: 1400, perRow: 4 }],
  retail: [{ kind: 'gondola', w: 1200, d: 600, h: 1400, gapX: 400, gapY: 1600, perRow: 6 }],
  wet: [{ kind: 'counter', w: 1800, d: 650, h: 900, gapX: 400, gapY: 1500, perRow: 2 }],
  plant: [{ kind: 'rack', w: 900, d: 800, h: 2000, gapX: 200, gapY: 1500, perRow: 4 }],
  storage: [{ kind: 'shelving', w: 1000, d: 600, h: 1800, gapX: 200, gapY: 1400, perRow: 3 }],
  circulation: [],
  boh: [{ kind: 'shelving', w: 1000, d: 600, h: 1800, gapX: 200, gapY: 1400, perRow: 3 }],
  atrium: []
};

const bboxOf = (poly) => {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), d: Math.max(...ys) - Math.min(...ys) };
};

let seq = 0;
const next = (prefix) => `${prefix}-${String(++seq).padStart(3, '0')}`;
export const resetIds = () => { seq = 0; };

export function furnishRoom(room, discipline = 'archB') {
  const kit = KITS[room.program];
  if (!kit || !kit.length) return [];

  const b = bboxOf(room.poly);
  const alongX = b.w >= b.d;
  const longLen = alongX ? b.w : b.d;
  const depth = alongX ? b.d : b.w;
  const usableDepth = depth - STRIP;
  const out = [];

  for (const item of kit) {
    if (usableDepth < item.d) continue;
    const rows = Math.min(Math.floor(usableDepth / (item.d + item.gapY)), 4);
    for (let row = 0; row < rows; row++) {
      const across = row * (item.d + item.gapY) + item.d / 2;
      const perRow = Math.min(Math.floor((longLen - 200) / (item.w + item.gapX)), item.perRow);
      for (let i = 0; i < perRow && out.length < MAX_ITEMS; i++) {
        const along = 200 + item.w / 2 + i * (item.w + item.gapX);
        out.push({
          id: next('FUR'),
          discipline,
          type: 'furniture',
          kind: item.kind,
          aabb: {
            x: Math.round(alongX ? b.x + along : b.x + across),
            y: Math.round(alongX ? b.y + across : b.y + along),
            z: 0,
            w: Math.round(alongX ? item.w : item.d),
            d: Math.round(alongX ? item.d : item.w),
            h: item.h
          },
          meta: { room: room.id, program: room.program }
        });
      }
    }
  }

  return out;
}

function sharedEdge(a, b, tol = 60) {
  const A = bboxOf(a.poly);
  const B = bboxOf(b.poly);
  const yOverlap = Math.min(A.y + A.d, B.y + B.d) - Math.max(A.y, B.y);
  const xOverlap = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);

  if (Math.abs(A.x + A.w - B.x) <= tol && yOverlap > 600) {
    return { axis: 'y', at: A.x + A.w, from: Math.max(A.y, B.y), to: Math.min(A.y + A.d, B.y + B.d), a: a.id, b: b.id };
  }
  if (Math.abs(B.x + B.w - A.x) <= tol && yOverlap > 600) {
    return { axis: 'y', at: B.x + B.w, from: Math.max(A.y, B.y), to: Math.min(A.y + A.d, B.y + B.d), a: a.id, b: b.id };
  }
  if (Math.abs(A.y + A.d - B.y) <= tol && xOverlap > 600) {
    return { axis: 'x', at: A.y + A.d, from: Math.max(A.x, B.x), to: Math.min(A.x + A.w, B.x + B.w), a: a.id, b: b.id };
  }
  if (Math.abs(B.y + B.d - A.y) <= tol && xOverlap > 600) {
    return { axis: 'x', at: B.y + B.d, from: Math.max(A.x, B.x), to: Math.min(A.x + A.w, B.x + B.w), a: a.id, b: b.id };
  }
  return null;
}

export function partitionsFor(plan, discipline = 'archB', roomIds = null) {
  const out = [];
  for (let i = 0; i < plan.rooms.length; i++) {
    const a = plan.rooms[i];
    if (roomIds && !roomIds.includes(a.id)) continue;
    for (let j = i + 1; j < plan.rooms.length; j++) {
      const b = plan.rooms[j];
      if (a.program === b.program) continue;
      if (a.program === 'circulation' || b.program === 'circulation') continue;
      const edge = sharedEdge(a, b);
      if (!edge) continue;

      const len = edge.to - edge.from;
      out.push({
        id: next('PRT'),
        discipline,
        type: 'partition',
        aabb: edge.axis === 'y'
          ? { x: Math.round(edge.at - WALL_T / 2), y: Math.round(edge.from), z: 0, w: WALL_T, d: Math.round(len), h: 3000 }
          : { x: Math.round(edge.from), y: Math.round(edge.at - WALL_T / 2), z: 0, w: Math.round(len), d: WALL_T, h: 3000 },
        meta: { between: [a.id, b.id] }
      });
    }
  }
  return out;
}

export function doorsFor(partitions, plan, discipline = 'archB') {
  const byId = new Map(plan.rooms.map((r) => [r.id, r]));
  const out = [];

  for (const p of partitions) {
    const [aId, bId] = p.meta.between;
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b) continue;

    const vertical = p.aabb.d >= p.aabb.w;
    const leaf = PROGRAM_DOOR[b.program] || PROGRAM_DOOR[a.program] || 900;
    const swingTo = a.area <= b.area ? a.id : b.id;

    out.push({
      id: next('DOR'),
      discipline,
      type: 'door',
      aabb: vertical
        ? { x: p.aabb.x, y: Math.round(p.aabb.y + p.aabb.d / 2 - leaf / 2), z: 0, w: WALL_T, d: leaf, h: 2100 }
        : { x: Math.round(p.aabb.x + p.aabb.w / 2 - leaf / 2), y: p.aabb.y, z: 0, w: leaf, d: WALL_T, h: 2100 },
      meta: { room: swingTo, between: [aId, bId], swing: 'single', leafW: leaf }
    });
  }

  return out;
}

export function interiors(plan, discipline = 'archB', roomIds = null) {
  const inScope = (r) => !roomIds || roomIds.includes(r.id);
  const furniture = plan.rooms.filter(inScope).flatMap((r) => furnishRoom(r, discipline));
  const partitions = partitionsFor(plan, discipline, roomIds);
  return [...furniture, ...partitions, ...doorsFor(partitions, plan, discipline)];
}
