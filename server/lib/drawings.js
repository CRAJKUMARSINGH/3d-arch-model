import { G, esc } from './svg.js';
import { CEIL_H } from './model.js';
import { dimensionSet, doorTags, roomTags, doorSchedule } from './dims.js';

const SHEET = { w: 1587, h: 1123 };
const M = 120;
const TB = { w: 470, h: 130 };

const LAYER = {
  archA: { wall: '#111', partition: '#334155', column: '#111', door: '#b45309', window: '#0369a1', furniture: '#64748b', slab: '#e2e8f0' },
  archB: { partition: '#475569', furniture: '#94a3b8' },
  strA: { beam: '#111', column: '#111', slab: '#f1f5f9' },
  strB: { beam: '#334155', column: '#334155' },
  mepA: { duct: '#1d4ed8', sprinkler: '#0e7490' },
  mepB: { pipe: '#be123c', conduit: '#a16207' }
};

function makeProjector(bbox) {
  const usableW = SHEET.w - M * 2 - TB.w + 80;
  const usableH = SHEET.h - M * 2 - TB.h - 110;
  const s = Math.min(usableW / bbox.w, usableH / bbox.d);
  const ox = M + (usableW - bbox.w * s) / 2;
  const oy = M + 110 + (usableH - bbox.d * s) / 2;
  return { project: (x, y) => [ox + (x - bbox.x) * s, oy + (y - bbox.y) * s], s };
}

function drawElements(elements, project, s, { skip = [] } = {}) {
  return elements.filter((e) => !skip.includes(e.type)).map((e) => {
    const stroke = LAYER[e.discipline]?.[e.type] || '#94a3b8';

    // A run service carries an explicit centreline: draw the route itself so a
    // spliced jog reads as a detour, not a sideways copy of the same box.
    if (e.route && e.route.length >= 2) {
      const pts = e.route.map((p) => {
        const [px, py] = project(p.x, p.y);
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      }).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`;
    }

    const [x, y] = project(e.aabb.x, e.aabb.y);
    const w = e.aabb.w * s;
    const d = e.aabb.d * s;
    const fill = stroke;
    const solid = ['wall', 'partition', 'column', 'beam', 'duct', 'pipe'].includes(e.type);
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(w, 0.8).toFixed(1)}" height="${Math.max(d, 0.8).toFixed(1)}"
      fill="${solid ? fill : 'none'}" fill-opacity="${solid ? 0.9 : 0}" stroke="${fill}" stroke-width="0.7"/>`;
  }).join('');
}

function titleBlock({ no, name, title, scale, date, rev = 'A' }) {
  const x = SHEET.w - M - TB.w;
  const y = SHEET.h - M - TB.h;
  return `<g>
    <rect x="${x}" y="${y}" width="${TB.w}" height="${TB.h}" fill="#fff" stroke="#111" stroke-width="1.5"/>
    <line x1="${x}" y1="${y + 44}" x2="${x + TB.w}" y2="${y + 44}" stroke="#111" stroke-width="1"/>
    <line x1="${x}" y1="${y + 88}" x2="${x + TB.w}" y2="${y + 88}" stroke="#111" stroke-width="1"/>
    <line x1="${x + 300}" y1="${y + 88}" x2="${x + 300}" y2="${y + TB.h}" stroke="#111" stroke-width="1"/>
    <text x="${x + 12}" y="${y + 20}" font-family="Georgia, serif" font-size="15" fill="#111">AEC Forge</text>
    <text x="${x + 12}" y="${y + 36}" font-family="monospace" font-size="9" fill="#475569">Six-agent fit-out pipeline</text>
    <text x="${x + 12}" y="${y + 64}" font-family="Georgia, serif" font-size="14" fill="#111">${esc(name)}</text>
    <text x="${x + 12}" y="${y + 80}" font-family="monospace" font-size="9" fill="#475569">${esc(title)}</text>
    <text x="${x + 12}" y="${y + 106}" font-family="monospace" font-size="9" fill="#111">1:${Math.round(scale)}</text>
    <text x="${x + 12}" y="${y + 120}" font-family="monospace" font-size="8" fill="#64748b">${date}</text>
    <text x="${x + 316}" y="${y + 106}" font-family="monospace" font-size="9" fill="#111">REV ${rev}</text>
    <text x="${x + 316}" y="${y + 120}" font-family="monospace" font-size="8" fill="#64748b">SHEET</text>
    <text x="${x + TB.w - 12}" y="${y + 120}" font-family="monospace" font-size="16" fill="#111" text-anchor="end">${esc(no)}</text>
  </g>`;
}

function frame({ no, name, title, scale, date, rev }, inner) {
  return G(`<rect width="${SHEET.w}" height="${SHEET.h}" fill="#fff"/>
    <rect x="${M - 26}" y="${M - 26}" width="${SHEET.w - (M - 26) * 2}" height="${SHEET.h - (M - 26) * 2}" fill="none" stroke="#111" stroke-width="1.4"/>
    ${inner}
    ${titleBlock({ no, name, title, scale, date, rev })}`, SHEET.w, SHEET.h);
}

const STAMP = new Date().toISOString().slice(0, 10);

// The sheet the announcement centres on: every discipline on one plate, drawn
// after the resolver has run, with the clashes that survived marked in red and
// the element count this run actually produced (not the ad's 110+).
function coordinationSheet(model, plan, open, rev = 'A') {
  const { project, s } = makeProjector(plan.bbox);
  const els = model.elements;
  const clashes = [...open].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

  const markers = clashes.map((c) => {
    const [x, y] = project(c.at.x, c.at.y);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5" fill="none" stroke="#dc2626" stroke-width="1.6"/>` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="#dc2626"/>`;
  }).join('');

  const legend = [['#111', 'wall / column'], ['#334155', 'partition'], ['#1d4ed8', 'duct'],
    ['#be123c', 'pipe'], ['#0e7490', 'sprinkler'], ['#dc2626', 'open clash']]
    .map(([c, label], i) => `<rect x="${M + i * 168}" y="${M + 66}" width="10" height="10" fill="${c}"/>` +
      `<text x="${M + i * 168 + 16}" y="${M + 75}" font-family="monospace" font-size="9" fill="#475569">${label}</text>`).join('');

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">LEVEL 01 — COORDINATION PLAN</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">${els.length} elements · ${clashes.length} open clash${clashes.length === 1 ? '' : 'es'} after resolution · six agents, one plate</text>
    ${legend}
    ${drawElements(els, project, s)}
    ${markers}`;

  return {
    no: 'C-001',
    name: 'Coordination plan',
    title: 'Level 01 — COORDINATION PLAN',
    rev,
    scale: 1 / s,
    svg: frame({ no: 'C-001', name: 'Coordination plan', title: `Level 01 — coordination plan · ${els.length} elements`, scale: 1 / s, date: STAMP, rev }, inner)
  };
}

function planSheet(model, plan, { no, name, title, include, annotation, rev = 'A' }) {
  const { project, s } = makeProjector(plan.bbox);
  const els = model.elements.filter((e) => include.includes(e.discipline));
  const inner = drawElements(els, project, s) + annotation(els, project, s);
  return { no, name, title, rev, scale: 1 / s, svg: frame({ no, name, title, scale: 1 / s, date: STAMP, rev }, inner) };
}

export function sheets(model, plan, { open = [], revFor = () => 'A' } = {}) {
  const rev = (no) => revFor(no) ?? 'A';
  const out = [];

  out.push(coordinationSheet(model, plan, open, rev('C-001')));

  out.push(planSheet(model, plan, {
    no: 'A-101', name: 'General arrangement plan', title: 'Level 01 — fit-out', rev: rev('A-101'),
    include: ['archA', 'archB'],
    annotation: (els, project) => {
      const tags = doorTags(els, project);
      return dimensionSet(plan.bbox, plan.gridLines, project) + roomTags(plan.rooms, project) + tags.svg;
    }
  }));

  out.push(planSheet(model, plan, {
    no: 'A-102', name: 'Reflected ceiling plan', title: `Level 01 — ceiling at ${CEIL_H} mm`, rev: rev('A-102'),
    include: ['archA', 'mepA', 'mepB'],
    annotation: (els, project, s) => {
      const grid = [];
      for (let x = plan.bbox.x; x <= plan.bbox.x + plan.bbox.w; x += 600) {
        const [sx, sy] = project(x, plan.bbox.y);
        const [, ey] = project(x, plan.bbox.y + plan.bbox.d);
        grid.push(`<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#cbd5e1" stroke-width="0.4"/>`);
      }
      return `<g>${grid.join('')}</g>`;
    }
  }));

  out.push(planSheet(model, plan, {
    no: 'S-201', name: 'Structural framing plan', title: 'Level 01 — steel and slab', rev: rev('S-201'),
    include: ['strA', 'strB'],
    annotation: () => ''
  }));

  out.push(planSheet(model, plan, {
    no: 'M-301', name: 'MEP services plan', title: 'Level 01 — ductwork, pipe, sprinkler', rev: rev('M-301'),
    include: ['mepA', 'mepB'],
    annotation: () => ''
  }));

  out.push(scheduleSheet(model, plan, rev('D-501')));
  return out;
}

function scheduleSheet(model, plan, rev = 'A') {
  const { rows } = doorSchedule(model.elements, plan);
  const cols = [70, 260, 150, 130, 130, 150];
  const heads = ['TAG', 'ROOM', 'SIZE (mm)', 'SWING', 'RATING', 'LEAF'];
  const x0 = M;
  let y = M + 40;

  const head = heads.map((h, i) => {
    const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
    return `<text x="${x}" y="${y}" font-family="monospace" font-size="10" fill="#111">${h}</text>`;
  }).join('');

  const body = rows.map((r) => {
    y += 22;
    const cells = [r.tag, r.room, r.size, r.swing, r.rating, r.leaf];
    const line = `<line x1="${x0}" y1="${y + 6}" x2="${x0 + cols.reduce((a, b) => a + b, 0)}" y2="${y + 6}" stroke="#e2e8f0" stroke-width="0.6"/>`;
    return cells.map((c, i) => {
      const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
      return `<text x="${x}" y="${y}" font-family="monospace" font-size="9" fill="#1e293b">${esc(c)}</text>`;
    }).join('') + line;
  }).join('');

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">Door schedule — ${rows.length} doors</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">Tags cross-reference A-101. Ratings per room program.</text>
    ${head}<line x1="${x0}" y1="${y + 6}" x2="${x0 + cols.reduce((a, b) => a + b, 0)}" y2="${y + 6}" stroke="#111" stroke-width="1"/>${body}`;

  return { no: 'D-501', name: 'Door schedule', title: 'Level 01 — all doors', rev, scale: 1, svg: frame({ no: 'D-501', name: 'Door schedule', title: 'Level 01', scale: 1, date: STAMP, rev }, inner) };
}

export function boqSheet(boq, rev = 'A') {
  const cols = [90, 340, 90, 120, 130];
  const heads = ['CODE', 'DESCRIPTION', 'QTY', 'RATE', 'TOTAL'];
  const x0 = M;
  let y = M + 60;

  const head = heads.map((h, i) => {
    const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
    return `<text x="${x}" y="${y}" font-family="monospace" font-size="10" fill="#111">${h}</text>`;
  }).join('');

  const body = boq.rows.map((r) => {
    y += 22;
    const cells = [r.code, r.desc, `${r.qty} ${r.unit}`, r.rate.toFixed(2), r.total.toFixed(2)];
    return cells.map((c, i) => {
      const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
      return `<text x="${x}" y="${y}" font-family="monospace" font-size="9" fill="#1e293b">${esc(c)}</text>`;
    }).join('');
  }).join('');

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">Bill of quantities</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">Measured from the resolved model. Contingency 10%. Rate basis ×${(boq.multiplier ?? 1).toFixed(2)}.</text>
    ${head}<line x1="${x0}" y1="${y + 6}" x2="${x0 + cols.reduce((a, b) => a + b, 0)}" y2="${y + 6}" stroke="#111" stroke-width="1"/>
    ${body}
    <text x="${x0 + 400}" y="${y + 40}" font-family="monospace" font-size="10" fill="#111">Subtotal</text>
    <text x="${x0 + 560}" y="${y + 40}" font-family="monospace" font-size="10" fill="#111" text-anchor="end">${boq.subtotal.toFixed(2)}</text>
    <text x="${x0 + 400}" y="${y + 58}" font-family="monospace" font-size="10" fill="#111">Contingency</text>
    <text x="${x0 + 560}" y="${y + 58}" font-family="monospace" font-size="10" fill="#111" text-anchor="end">${boq.contingency.toFixed(2)}</text>
    <text x="${x0 + 400}" y="${y + 82}" font-family="Georgia, serif" font-size="14" fill="#111">Total</text>
    <text x="${x0 + 560}" y="${y + 82}" font-family="Georgia, serif" font-size="14" fill="#111" text-anchor="end">${boq.total.toFixed(2)}</text>`;

  return { no: 'Q-401', name: 'Bill of quantities', title: 'Level 01 — measured', rev, scale: 1, svg: frame({ no: 'Q-401', name: 'Bill of quantities', title: 'Measured', scale: 1, date: STAMP, rev }, inner) };
}
