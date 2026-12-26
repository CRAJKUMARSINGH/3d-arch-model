// The DXF export — the sibling of the planner's DXF import. `toDxf` writes the
// room outlines (and their voids) as closed LWPOLYLINEs on ROOMS/HOLES layers,
// with a text label per room, in millimetres ($INSUNITS 4). The result is the
// inverse of `parsePlan(text, '*.dxf')`: re-importing rebuilds the plate, so the
// exported geometry and the imported plan agree on every outline area.
import { centroid } from './geom.js';
import { programOf } from './plan.js';

// The import recovers a room's program by reading its label back through the
// same rule table, so a label that matches no rule would throw on re-import.
// Emit the name when it round-trips, otherwise a canonical word that reads back
// as the same program (chosen to miss the earlier rules that also match — the
// boh rule, for one, swallows "office" and "storage").
const PROGRAM_WORD = {
  wet: 'Toilets', plant: 'Plant room', atrium: 'Atrium', circulation: 'Corridor',
  retail: 'Retail unit', boh: 'Back of house', storage: 'Stockroom', office: 'Reception'
};
const labelFor = (room) =>
  room.name && programOf(room.name) === room.program ? room.name : PROGRAM_WORD[room.program] ?? room.name;

const round = (n) => Math.round(Number(n) || 0);
const num = (code, value) => `${code}\n${value}\n`;

const vertices = (pts) => pts.map((p) => num(10, round(p.x)) + num(20, round(p.y))).join('');

const polyline = (pts, layer) =>
  num(0, 'LWPOLYLINE') + num(8, layer) + num(90, pts.length) + num(70, 1) + vertices(pts);

const text = (value, at) =>
  num(0, 'TEXT') + num(8, 'ROOM-TAGS') + num(10, round(at.x)) + num(20, round(at.y)) + num(1, String(value));

const HEADER = num(0, 'SECTION') + num(2, 'HEADER') + num(9, '$INSUNITS') + num(70, 4) + num(0, 'ENDSEC');
const FOOTER = num(0, 'ENDSEC') + num(0, 'EOF');

export function toDxf(plan) {
  const body = [];
  for (const room of plan?.rooms ?? []) {
    if (!Array.isArray(room.poly) || room.poly.length < 3) continue;
    body.push(polyline(room.poly, 'ROOMS'));
    for (const hole of room.holes ?? []) {
      if (Array.isArray(hole) && hole.length >= 3) body.push(polyline(hole, 'HOLES'));
    }
    // The label sits at the centre of the outline, so the import matches it to
    // this room and infers the same program from the name.
    const label = labelFor(room);
    if (label) body.push(text(label, centroid(room.poly)));
  }
  return HEADER + num(0, 'SECTION') + num(2, 'ENTITIES') + body.join('') + FOOTER;
}
