import * as G from './geom.js';

export const LEVEL_H = 3600;
export const SLAB_T = 200;
export const CEIL_H = 2700;
export const WALL_T = 150;
export const PART_T = 100;
export const COL_SQ = 450;
export const GRID = 6000;

export const DISC = { ARCH: 'ARCH', STR: 'STR', MEP: 'MEP', FFE: 'FFE' };
export const PROGRAM_DOOR = { office: 900, retail: 1200, wet: 900, plant: 1000, storage: 900, circulation: 1000, boh: 900, atrium: 1000 };

// A storey number is a 0-based stack index; the plate's own z origin is that
// many storey heights above datum. A single-storey plate is level 0 and every
// z expression reduces to what it was before levels existed.
export const clampLevel = (level) => Math.max(0, Math.round(Number(level) || 0));
export const levelElevation = (level) => clampLevel(level) * LEVEL_H;

// The label a sheet names itself by: '01' for one storey, '01–02' for a stack.
export const levelLabel = (levels) => {
  const pad = (n) => String(n + 1).padStart(2, '0');
  const list = [...new Set((levels ?? []).map(clampLevel))].sort((a, b) => a - b);
  if (!list.length) return pad(0);
  return list[0] === list.at(-1) ? pad(list[0]) : `${pad(list[0])}–${pad(list.at(-1))}`;
};

const seqs = new Map();
export const resetIds = () => seqs.clear();

export function makeElement(p) {
  const key = p.meta?.agent || p.discipline;
  const n = (seqs.get(key) || 0) + 1;
  seqs.set(key, n);
  return {
    id: `${key}-${String(n).padStart(5, '0')}`,
    level: clampLevel(p.level),
    ...p,
    meta: p.meta || {}
  };
}

export const area = (a) => a.w * a.h;
export const length = (a) => Math.max(a.w, a.d);

export function overlaps(a, b, tol = 20) {
  return (
    a.x + a.w - tol > b.x &&
    b.x + b.w - tol > a.x &&
    a.y + a.d - tol > b.y &&
    b.y + b.d - tol > a.y &&
    a.z + a.h - tol > b.z &&
    b.z + b.h - tol > a.z
  );
}

export function centroid(a) {
  return { x: a.x + a.w / 2, y: a.y + a.d / 2, z: a.z + a.h / 2 };
}

export function wall(discipline, type, x1, y1, x2, y2, thickness, z, height, meta, level = 0) {
  const horizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const aabb = horizontal
    ? { x: Math.min(x1, x2), y: y1 - thickness / 2, z, w: Math.abs(x2 - x1), d: thickness, h: height }
    : { x: x1 - thickness / 2, y: Math.min(y1, y2), z, w: thickness, d: Math.abs(y2 - y1), h: height };
  return makeElement({ discipline, type, level, aabb, meta });
}

export function polygonElement(p) {
  const box = G.bboxOfPoints(p.poly);
  const holes = (p.holes || []).map((h) => G.orient(h, false));
  return makeElement({
    discipline: p.discipline,
    type: p.type,
    level: p.level,
    aabb: { ...box, z: p.z, h: p.h },
    outline: { poly: G.orient(p.poly, true), holes },
    area: Math.round(G.areaWithHoles(p.poly, holes)),
    meta: p.meta
  });
}
