import { PROGRAM_DOOR, levelElevation } from './model.js';

const STRIP = 900;
const WALL_T = 100;
const MAX_ITEMS = 40;
const SWING_MARGIN = 50;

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

const seqs = new Map();
const next = (prefix) => {
  const n = (seqs.get(prefix) || 0) + 1;
  seqs.set(prefix, n);
  return `${prefix}-${String(n).padStart(3, '0')}`;
};
export const resetIds = () => seqs.clear();

const covers = (aabb, c) =>
  aabb.x < c.x + c.w && c.x < aabb.x + aabb.w &&
  aabb.y < c.y + c.d && c.y < aabb.y + aabb.d;

export function furnishRoom(room, discipline = 'archB', clearances = []) {
  const kit = KITS[room.program];
  if (!kit || !kit.length) return [];

  const lv = room.level ?? 0;
  const z0 = levelElevation(lv);
  const b = bboxOf(room.poly);
  const alongX = b.w >= b.d;
  const longLen = alongX ? b.w : b.d;
  const depth = alongX ? b.d : b.w;
  const usableDepth = depth - STRIP;
  const blocked = clearances.filter((c) => c.room === room.id);
  const out = [];

  for (const item of kit) {
    if (usableDepth < item.d) continue;
    const rows = Math.min(Math.floor(usableDepth / (item.d + item.gapY)), 4);
    for (let row = 0; row < rows; row++) {
      const across = row * (item.d + item.gapY) + item.d / 2;
      const perRow = Math.min(Math.floor((longLen - 200) / (item.w + item.gapX)), item.perRow);
      for (let i = 0; i < perRow && out.length < MAX_ITEMS; i++) {
        const along = 200 + item.w / 2 + i * (item.w + item.gapX);
        const aabb = {
          x: Math.round(alongX ? b.x + along : b.x + across),
          y: Math.round(alongX ? b.y + across : b.y + along),
          z: z0,
          w: Math.round(alongX ? item.w : item.d),
          d: Math.round(alongX ? item.d : item.w),
          h: item.h
        };
        if (blocked.some((c) => covers(aabb, c))) continue;
        out.push({
          id: next('FUR'),
          discipline,
          type: 'furniture',
          level: lv,
          kind: item.kind,
          aabb,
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

function partitionEdges(plan, roomIds = null) {
  const out = [];
  for (let i = 0; i < plan.rooms.length; i++) {
    const a = plan.rooms[i];
    if (roomIds && !roomIds.includes(a.id)) continue;
    for (let j = i + 1; j < plan.rooms.length; j++) {
      const b = plan.rooms[j];
      if ((a.level ?? 0) !== (b.level ?? 0)) continue;
      if (a.program === b.program) continue;
      if (a.program === 'circulation' || b.program === 'circulation') continue;
      const edge = sharedEdge(a, b);
      if (edge) out.push({ edge, a, b });
    }
  }
  return out;
}

export function partitionsFor(plan, discipline = 'archB', roomIds = null) {
  return partitionEdges(plan, roomIds).map(({ edge, a }) => {
    const lv = a.level ?? 0;
    const len = edge.to - edge.from;
    return {
      id: next('PRT'),
      discipline,
      type: 'partition',
      level: lv,
      aabb: edge.axis === 'y'
        ? { x: Math.round(edge.at - WALL_T / 2), y: Math.round(edge.from), z: levelElevation(lv), w: WALL_T, d: Math.round(len), h: 3000 }
        : { x: Math.round(edge.from), y: Math.round(edge.at - WALL_T / 2), z: levelElevation(lv), w: Math.round(len), d: WALL_T, h: 3000 },
      meta: { between: [edge.a, edge.b], level: lv }
    };
  });
}

function doorSpecs(edges) {
  return edges.map(({ edge, a, b }) => ({
    edge,
    vertical: edge.axis === 'y',
    leaf: PROGRAM_DOOR[b.program] || PROGRAM_DOOR[a.program] || 900,
    swingTo: a.area <= b.area ? a.id : b.id,
    programs: [a.program, b.program],
    between: [a.id, b.id]
  }));
}

export function doorsFor(partitions, plan, discipline = 'archB') {
  const byId = new Map(plan.rooms.map((r) => [r.id, r]));
  const specs = doorSpecs(partitionEdges(plan));

  return partitions.map((p) => {
    const spec = specs.find((s) => s.between.join() === p.meta.between.join());
    if (!spec) return null;
    const swingRoom = byId.get(spec.swingTo);
    if (!swingRoom) return null;

    const lv = byId.get(spec.between[0])?.level ?? 0;
    const { edge, vertical, leaf } = spec;
    const mid = (edge.from + edge.to) / 2;

    return {
      id: next('DOR'),
      discipline,
      type: 'door',
      level: lv,
      aabb: vertical
        ? { x: Math.round(edge.at - WALL_T / 2), y: Math.round(mid - leaf / 2), z: levelElevation(lv), w: WALL_T, d: leaf, h: 2100 }
        : { x: Math.round(mid - leaf / 2), y: Math.round(edge.at - WALL_T / 2), z: levelElevation(lv), w: leaf, d: WALL_T, h: 2100 },
      meta: {
        room: spec.swingTo,
        between: spec.between,
        programs: spec.programs,
        swing: 'single',
        leafW: leaf
      }
    };
  }).filter(Boolean);
}

// The swept quadrant of a single-leaf door: leaf-length square on the swing
// side of the partition. Furniture inside it is not buildable.
export function swingClearances(plan) {
  return doorSpecs(partitionEdges(plan)).map((spec) => {
    const rooms = plan.rooms.filter((r) => spec.between.includes(r.id));
    const swingRoom = rooms.find((r) => r.id === spec.swingTo) ?? rooms[0];
    const b = bboxOf(swingRoom.poly);
    const { edge, vertical, leaf } = spec;
    const mid = (edge.from + edge.to) / 2;
    const dir = vertical
      ? Math.sign(b.x + b.w / 2 - edge.at)
      : Math.sign(b.y + b.d / 2 - edge.at);

    return vertical
      ? { room: spec.swingTo, x: dir > 0 ? edge.at : edge.at - leaf, y: mid - leaf / 2 - SWING_MARGIN, w: leaf, d: leaf + 2 * SWING_MARGIN, between: spec.between }
      : { room: spec.swingTo, y: dir > 0 ? edge.at : edge.at - leaf, x: mid - leaf / 2 - SWING_MARGIN, d: leaf, w: leaf + 2 * SWING_MARGIN, between: spec.between };
  });
}

export function interiors(plan, discipline = 'archB', roomIds = null) {
  const inScope = (r) => !roomIds || roomIds.includes(r.id);
  const clearances = swingClearances(plan);
  const furniture = plan.rooms.filter(inScope).flatMap((r) => furnishRoom(r, discipline, clearances));
  const partitions = partitionsFor(plan, discipline, roomIds);
  return [...furniture, ...partitions, ...doorsFor(partitions, plan, discipline)];
}
