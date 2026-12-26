import * as G from './geom.js';
import { CEIL_H, clampLevel } from './model.js';

const RULES = [
  [/toilet|wc|rest|wash|shower/i, 'wet'],
  [/plant|mech|elec|riser|switch|tank/i, 'plant'],
  [/atrium|void|concourse|mall/i, 'atrium'],
  [/corridor|circulation|passage|lobby|escalator/i, 'circulation'],
  [/store|retail|unit|shop|kiosk|cafe|dining|restaurant/i, 'retail'],
  [/boh|back of house|office|staff|storage|loading|it room/i, 'boh'],
  [/storage|stockroom|records|clean store|clinical waste/i, 'storage'],
  [/office|reception|consult|staff|management|admin/i, 'office'],
  [/treatment|exam|waiting|entrance|imaging/i, 'office']
];

export const programOf = (name) => (RULES.find(([re]) => re.test(name)) || [null, null])[1];

// The storeys a plan actually stacks, ascending. A single-storey plate is [0].
export function levelsOf(plan) {
  const levels = new Set((plan?.rooms || []).map((r) => clampLevel(r.level)));
  if (!levels.size) levels.add(0);
  return [...levels].sort((a, b) => a - b);
}

const UNITS = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };

export function parsePlan(text, filename = 'plan.json') {
  if (!text || !text.trim()) throw new Error('Empty plan.');
  if (/\.json$/i.test(filename) || /^\s*\{/.test(text)) return fromJson(text, filename);
  if (/\.dxf$/i.test(filename) || /SECTION/i.test(text)) return fromDxf(text, filename);
  throw new Error('Unsupported plan. Send .json or .dxf.');
}

function normalise(raw, { void: planVoid = 0, level: planLevel = 0 } = {}) {
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('Plan has no rooms.');
  if (raw.length > 400) throw new Error('Cap is 400 rooms per run.');

  return raw.map((r, i) => {
    const name = String(r.name || `Room ${i + 1}`);
    const program = r.program || programOf(name);
    if (!program) throw new Error(`Room ${r.id ?? i} has no program and "${name}" matches no rule.`);

    const poly = Array.isArray(r.poly) && r.poly.length >= 3
      ? r.poly.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }))
      : rectPoly(r);

    if (G.areaOf(poly) < 900 * 900) throw new Error(`Room ${r.id ?? i} is under 0.81 m².`);

    return {
      id: String(r.id || `R${String(i + 1).padStart(3, '0')}`),
      name,
      program,
      // A storey index. Absent, it is the plan's own storey — 0 for every plan
      // that predates levels, so single-storey geometry is unchanged.
      level: clampLevel(r.level ?? planLevel),
      void: Math.max(0, Math.round(Number(r.void ?? planVoid))),
      poly,
      holes: (r.holes || []).map((h) => h.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }))),
      bbox: G.bboxOfPoints(poly),
      area: Math.round(G.areaOf(poly))
    };
  });
}

function rectPoly(r) {
  const x = Math.round(Number(r.x) || 0);
  const y = Math.round(Number(r.y) || 0);
  const w = Math.round(Number(r.w));
  const d = Math.round(Number(r.d));
  if (!Number.isFinite(w) || !Number.isFinite(d)) throw new Error('Room needs a poly, or w and d.');
  return [{ x, y }, { x: x + w, y }, { x: x + w, y: y + d }, { x, y: y + d }];
}

function plateBbox(rooms, planVoid = 0) {
  const xs = rooms.flatMap((r) => r.poly.map((p) => p.x));
  const ys = rooms.flatMap((r) => r.poly.map((p) => p.y));
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return {
    x,
    y,
    w: Math.max(...xs) - x,
    d: Math.max(...ys) - y,
    h: CEIL_H + planVoid
  };
}

// A plan is a flat room list, a flat list plus a default storey, or an explicit
// stack of levels (each level's index or its own `level`). All three reduce to
// the one flat list the engine already understands.
function roomsFromDoc(doc) {
  if (Array.isArray(doc.rooms)) return { rooms: doc.rooms, level: clampLevel(doc.level) };
  if (Array.isArray(doc.levels)) {
    const rooms = [];
    doc.levels.forEach((lvl, i) => {
      const level = clampLevel(lvl.level ?? i);
      for (const r of lvl.rooms ?? []) rooms.push({ level, ...r, level: r.level ?? level });
    });
    return { rooms, level: 0 };
  }
  return { rooms: [], level: 0 };
}

function fromJson(text, filename) {
  let doc;
  try { doc = JSON.parse(text); }
  catch { throw new Error('Plan JSON is not valid JSON.'); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) throw new Error('Plan must be a JSON object.');

  const planVoid = Math.max(0, Math.round(Number(doc.void ?? 0)));
  const { rooms: raw, level } = roomsFromDoc(doc);
  const rooms = normalise(raw, { void: planVoid, level });
  return {
    filename,
    void: planVoid,
    units: 'mm',
    source: 'json',
    level,
    rooms,
    bbox: plateBbox(rooms, planVoid),
    gridLines: doc.gridLines ?? [],
    doors: doc.doors ?? [],
    rates: doc.rates,
    notes: doc.notes,
    lang: typeof doc.lang === 'string' && doc.lang.trim() ? doc.lang.trim() : undefined
  };
}

// Read the ENTITIES list and the BLOCKS table in one pass. A block definition
// is a named list of entities in local coordinates; an INSERT references it and
// places it with a translation, rotation and scale, which `fromDxf` explodes.
function readSections(text) {
  const lines = text.split(/\r?\n/);
  const entities = [];
  const blocks = new Map();
  let section = '';
  let current = null;
  let block = null;
  for (let i = 0; i < lines.length - 1; i += 2) {
    const code = lines[i].trim();
    const value = lines[i + 1]?.trim();
    if (code === '0' && value === 'SECTION') { section = 'pending'; continue; }
    if (code === '2' && section === 'pending') { section = value; continue; }
    if (code === '0' && value === 'ENDSEC') { section = ''; current = null; block = null; continue; }

    if (section === 'BLOCKS') {
      if (code === '0' && value === 'BLOCK') { block = { name: null, entities: [] }; continue; }
      if (code === '0' && value === 'ENDBLK') { if (block?.name) blocks.set(block.name, block.entities); block = null; continue; }
      if (!block) continue;
      if (code === '0') { const e = { type: value, codes: [] }; block.entities.push(e); continue; }
      if (code === '2' && block.name === null && block.entities.length === 0) { block.name = value; continue; }
      const last = block.entities[block.entities.length - 1];
      if (last) last.codes.push([code, value]);
      continue;
    }

    if (section !== 'ENTITIES') continue;
    if (code === '0') {
      if (value === 'SEQEND') { current = null; continue; }
      current = { type: value, codes: [] };
      entities.push(current);
      continue;
    }
    if (current) current.codes.push([code, value]);
  }
  return { entities, blocks };
}

const nums = (entity, code) => entity.codes.filter(([c]) => c === code).map(([, v]) => Number(v));
const first = (entity, code) => Number(entity.codes.find(([c]) => c === code)?.[1]);
const opt = (entity, code, dflt = 0) => {
  const v = first(entity, code);
  return Number.isFinite(v) ? v : dflt;
};

// 2×3 affine matrix, point-major: [x'] = [a c e][x], [y'] = [b d f][y].
const applyMat = (m, p) => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });
const applyVec = (m, v) => ({ x: m.a * v.x + m.c * v.y, y: m.b * v.x + m.d * v.y });
const mulMat = (m, n) => ({
  a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b,
  c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
  e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f
});
// The uniform scale a matrix applies, for anything measured in drawing units
// under it (arc radii, ellipse major axes).
const scaleOfMat = (m) => Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));

const SPLINE_TOL = 5;
const MAX_EXPLODE = 8;

function fromDxf(text, filename) {
  const header = text.match(/\$INSUNITS\s*\r?\n\s*(\d+)/);
  const unit = UNITS[Number(header?.[1])] ?? 1;
  const { entities, blocks } = readSections(text);
  const segments = [];
  const rings = [];
  const labels = [];

  // The unit scale is folded into the root matrix, so every sampled point comes
  // out in millimetres and a nested block transform composes on top of it.
  const root = { a: unit, b: 0, c: 0, d: unit, e: 0, f: 0 };

  const insertMatrix = (entity) => {
    const rot = (opt(entity, '50') * Math.PI) / 180;
    const sx = opt(entity, '41', 1) || 1;
    const sy = opt(entity, '42', 1) || 1;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return { a: c * sx, b: s * sx, c: -s * sy, d: c * sy, e: opt(entity, '10'), f: opt(entity, '20') };
  };

  const ingest = (entity, mat, depth) => {
    if (entity.type === 'INSERT') {
      const name = entity.codes.find(([c]) => c === '2')?.[1];
      const children = name && blocks.get(name);
      if (children && depth < MAX_EXPLODE) {
        const inner = mulMat(mat, insertMatrix(entity));
        for (const child of children) ingest(child, inner, depth + 1);
      }
      return;
    }

    if (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') {
      const xs = nums(entity, '10');
      const ys = nums(entity, '20');
      const bulges = nums(entity, '42');
      const pts = xs.map((x, i) => applyMat(mat, { x, y: ys[i] })).filter((p) => Number.isFinite(p.y));
      if (pts.length < 2) return;
      const closed = (first(entity, '70') & 1) === 1;
      const ring = [pts[0]];
      const pairs = closed ? pts.length : pts.length - 1;
      for (let i = 0; i < pairs; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const arc = G.bulgeToPoints(a, b, bulges[i] || 0);
        ring.push(...arc.slice(1));
      }
      if (closed) rings.push(ring);
      else for (let i = 1; i < ring.length; i++) segments.push([ring[i - 1], ring[i]]);
      return;
    }

    if (entity.type === 'ARC') {
      const c = applyMat(mat, { x: opt(entity, '10'), y: opt(entity, '20') });
      const r = opt(entity, '40') * scaleOfMat(mat);
      const a1 = (opt(entity, '50') * Math.PI) / 180;
      const a2 = (opt(entity, '51') * Math.PI) / 180;
      const pts = G.sampleArc(c, r, a1, a2);
      for (let i = 1; i < pts.length; i++) segments.push([pts[i - 1], pts[i]]);
      return;
    }

    if (entity.type === 'CIRCLE') {
      const c = applyMat(mat, { x: opt(entity, '10'), y: opt(entity, '20') });
      rings.push(G.sampleCircle(c, opt(entity, '40') * scaleOfMat(mat)));
      return;
    }

    if (entity.type === 'ELLIPSE') {
      const c = applyMat(mat, { x: opt(entity, '10'), y: opt(entity, '20') });
      const major = applyVec(mat, { x: opt(entity, '11'), y: opt(entity, '21') });
      rings.push(G.sampleEllipse(c, major, opt(entity, '40', 1) || 1, opt(entity, '41'), opt(entity, '42', Math.PI * 2) || Math.PI * 2));
      return;
    }

    if (entity.type === 'SPLINE') {
      const ctrl = nums(entity, '10').map((x, i) => applyMat(mat, { x, y: nums(entity, '20')[i] }))
        .filter((p) => Number.isFinite(p.y));
      const fit = nums(entity, '11').map((x, i) => applyMat(mat, { x, y: nums(entity, '21')[i] }))
        .filter((p) => Number.isFinite(p.y));
      const closed = (opt(entity, '70') & 1) === 1;
      // Fit points sit on the curve, so they are interpolated then thinned to
      // the tolerance; a bare control polygon is evaluated as a B-spline.
      const pts = fit.length >= 2
        ? G.simplify(G.catmullRom(fit, 8), SPLINE_TOL)
        : G.sampleBSpline(ctrl, { degree: opt(entity, '71', 3), knots: nums(entity, '40'), tol: SPLINE_TOL, closed });
      for (let i = 1; i < pts.length; i++) segments.push([pts[i - 1], pts[i]]);
      return;
    }

    if (entity.type === 'TEXT' || entity.type === 'MTEXT') {
      const value = entity.codes.find(([c]) => c === '1')?.[1];
      const at = applyMat(mat, { x: opt(entity, '10'), y: opt(entity, '20') });
      if (value) labels.push({ text: value, at });
    }
  };

  for (const entity of entities) ingest(entity, root, 0);

  for (const ring of G.chainSegments(segments)) rings.push(ring);

  const unclose = (ring) =>
    ring.length > 3 && G.dist(ring[0], ring[ring.length - 1]) < 1 ? ring.slice(0, -1) : ring;

  const simplified = rings
    .map((r) => G.simplify(unclose(r), 30))
    .filter((r) => r.length >= 3 && G.areaOf(r) > 900 * 900);

  if (!simplified.length) throw new Error('No closed regions found in the DXF.');

  const outers = [];
  for (const ring of simplified) {
    const pt = ring[0];
    const container = simplified
      .filter((other) => other !== ring && G.pointInPolygon(pt, other))
      .sort((a, b) => G.areaOf(a) - G.areaOf(b))[0];
    if (container) {
      const owner = outers.find((o) => o.poly === container);
      if (owner) owner.holes.push(ring);
      else outers.push({ poly: container, holes: [ring] });
    } else if (!outers.some((o) => o.poly === ring)) {
      outers.push({ poly: ring, holes: [] });
    }
  }

  const rooms = normalise(outers.map((o) => {
    const c = G.centroid(o.poly);
    const label = labels.find((l) => G.pointInPolygon(l.at, o.poly) || G.dist(l.at, c) < 2000);
    return { name: label?.text, program: label ? undefined : 'retail', poly: o.poly, holes: o.holes };
  }), { void: 0 });

  return {
    filename,
    void: 0,
    units: 'mm',
    source: 'dxf',
    rooms,
    bbox: plateBbox(rooms, 0),
    gridLines: [],
    doors: []
  };
}

export function demoPlan() {
  const rooms = [];
  let n = 0;
  const rect = (name, x, y, w, d) => rooms.push({ id: `R${++n}`, name, x, y, w, d });

  const atrium = [];
  const cx = 30000;
  const cy = 20000;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 16) {
    atrium.push({ x: cx + Math.cos(a) * 6000, y: cy + Math.sin(a) * 6000 });
  }
  rooms.push({ id: `R${++n}`, name: 'Atrium', poly: atrium });

  for (let i = 0; i < 5; i++) {
    rect(`Retail unit ${i + 1}`, 3000 + i * 6000, 3000, 5400, 9000);
    rect(`Retail unit ${i + 6}`, 3000 + i * 6000, 28000, 5400, 9000);
  }
  rect('Concourse corridor', 3000, 12500, 54000, 3000);
  rect('Male toilets', 39000, 14000, 6000, 5500);
  rect('Female toilets', 45000, 14000, 6000, 5500);
  rect('Plant room', 51000, 14000, 6000, 5500);
  rect('Electrical riser', 51000, 19800, 3000, 3000);
  rect('Back of house', 39000, 20000, 18000, 7000);
  rect('Loading bay', 51000, 27000, 6000, 8000);

  const normal = normalise(rooms, { void: 900 });
  return {
    filename: 'demo',
    void: 900,
    units: 'mm',
    source: 'demo',
    rooms: normal,
    bbox: plateBbox(normal, 900),
    gridLines: [],
    rates: { multiplier: 1 },
    notes: 'Demo plate. Atrium is curved; services run through the corridor and beam zone.'
  };
}
