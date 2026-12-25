import * as G from './geom.js';
import { CEIL_H } from './model.js';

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

const programOf = (name) => (RULES.find(([re]) => re.test(name)) || [null, null])[1];
const UNITS = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };

export function parsePlan(text, filename = 'plan.json') {
  if (!text || !text.trim()) throw new Error('Empty plan.');
  if (/\.json$/i.test(filename) || /^\s*\{/.test(text)) return fromJson(text, filename);
  if (/\.dxf$/i.test(filename) || /SECTION/i.test(text)) return fromDxf(text, filename);
  throw new Error('Unsupported plan. Send .json or .dxf.');
}

function normalise(raw, { void: planVoid = 0 } = {}) {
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

function fromJson(text, filename) {
  const doc = JSON.parse(text);
  const planVoid = Math.max(0, Math.round(Number(doc.void ?? 0)));
  const rooms = normalise(doc.rooms, { void: planVoid });
  return {
    filename,
    void: planVoid,
    units: 'mm',
    source: 'json',
    rooms,
    bbox: plateBbox(rooms, planVoid),
    gridLines: doc.gridLines ?? [],
    doors: doc.doors ?? [],
    rates: doc.rates,
    notes: doc.notes
  };
}

function readEntities(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let section = '';
  let current = null;
  for (let i = 0; i < lines.length - 1; i += 2) {
    const code = lines[i].trim();
    const value = lines[i + 1]?.trim();
    if (code === '0' && value === 'SECTION') { section = 'pending'; continue; }
    if (code === '2' && section === 'pending') { section = value; continue; }
    if (code === '0' && value === 'ENDSEC') { section = ''; current = null; continue; }
    if (section !== 'ENTITIES') continue;
    if (code === '0') {
      if (value === 'SEQEND') { current = null; continue; }
      current = { type: value, codes: [] };
      out.push(current);
      continue;
    }
    if (current) current.codes.push([code, value]);
  }
  return out;
}

const nums = (entity, code) => entity.codes.filter(([c]) => c === code).map(([, v]) => Number(v));
const first = (entity, code) => Number(entity.codes.find(([c]) => c === code)?.[1]);

function fromDxf(text, filename) {
  const header = text.match(/\$INSUNITS\s*\r?\n\s*(\d+)/);
  const scale = UNITS[Number(header?.[1])] ?? 1;
  const segments = [];
  const rings = [];
  const labels = [];

  for (const entity of readEntities(text)) {
    if (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') {
      const xs = nums(entity, '10');
      const ys = nums(entity, '20');
      const bulges = nums(entity, '42');
      const pts = xs.map((x, i) => ({ x: x * scale, y: ys[i] * scale })).filter((p) => Number.isFinite(p.y));
      if (pts.length < 2) continue;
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
      continue;
    }

    if (entity.type === 'VERTEX') {
      const x = first(entity, '10') * scale;
      const y = first(entity, '20') * scale;
      if (Number.isFinite(x) && Number.isFinite(y)) (entity._holder ||= { pts: [] }).pts.push({ x, y });
      continue;
    }

    if (entity.type === 'ARC') {
      const c = { x: first(entity, '10') * scale, y: first(entity, '20') * scale };
      const r = first(entity, '40') * scale;
      const a1 = (first(entity, '50') * Math.PI) / 180;
      const a2 = (first(entity, '51') * Math.PI) / 180;
      const pts = G.sampleArc(c, r, a1, a2);
      for (let i = 1; i < pts.length; i++) segments.push([pts[i - 1], pts[i]]);
      continue;
    }

    if (entity.type === 'CIRCLE') {
      const c = { x: first(entity, '10') * scale, y: first(entity, '20') * scale };
      const r = first(entity, '40') * scale;
      rings.push(G.sampleCircle(c, r));
      continue;
    }

    if (entity.type === 'ELLIPSE') {
      const c = { x: first(entity, '10') * scale, y: first(entity, '20') * scale };
      const major = { x: first(entity, '11') * scale, y: first(entity, '21') * scale };
      rings.push(G.sampleEllipse(c, major, first(entity, '40') || 1, first(entity, '41') || 0, first(entity, '42') || Math.PI * 2));
      continue;
    }

    if (entity.type === 'SPLINE') {
      const xs = nums(entity, '10');
      const ys = nums(entity, '20');
      const ctrl = xs.map((x, i) => ({ x: x * scale, y: ys[i] * scale })).filter((p) => Number.isFinite(p.y));
      const pts = G.catmullRom(ctrl, 8);
      for (let i = 1; i < pts.length; i++) segments.push([pts[i - 1], pts[i]]);
      continue;
    }

    if (entity.type === 'TEXT' || entity.type === 'MTEXT') {
      const value = entity.codes.find(([c]) => c === '1')?.[1];
      const at = { x: first(entity, '10') * scale, y: first(entity, '20') * scale };
      if (value) labels.push({ text: value, at });
    }
  }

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
