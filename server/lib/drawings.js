import { G, esc } from './svg.js';
import { CEIL_H, levelLabel } from './model.js';
import { levelsOf } from './plan.js';
import { dimensionSet, doorTags, roomTags, doorSchedule, windowSchedule, finishSchedule, equipmentSchedule } from './dims.js';
import { stringsFor, fill, DEFAULT_LOCALE } from './i18n.js';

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

function titleBlock({ no, name, title, scale, date, rev = 'A', strings = stringsFor() }) {
  const x = SHEET.w - M - TB.w;
  const y = SHEET.h - M - TB.h;
  return `<g>
    <rect x="${x}" y="${y}" width="${TB.w}" height="${TB.h}" fill="#fff" stroke="#111" stroke-width="1.5"/>
    <line x1="${x}" y1="${y + 44}" x2="${x + TB.w}" y2="${y + 44}" stroke="#111" stroke-width="1"/>
    <line x1="${x}" y1="${y + 88}" x2="${x + TB.w}" y2="${y + 88}" stroke="#111" stroke-width="1"/>
    <line x1="${x + 300}" y1="${y + 88}" x2="${x + 300}" y2="${y + TB.h}" stroke="#111" stroke-width="1"/>
    <text x="${x + 12}" y="${y + 20}" font-family="Georgia, serif" font-size="15" fill="#111">AEC Forge</text>
    <text x="${x + 12}" y="${y + 36}" font-family="monospace" font-size="9" fill="#475569">${esc(strings.sub)}</text>
    <text x="${x + 12}" y="${y + 64}" font-family="Georgia, serif" font-size="14" fill="#111">${esc(name)}</text>
    <text x="${x + 12}" y="${y + 80}" font-family="monospace" font-size="9" fill="#475569">${esc(title)}</text>
    <text x="${x + 12}" y="${y + 106}" font-family="monospace" font-size="9" fill="#111">${esc(strings.scaleLabel)}${Math.round(scale)}</text>
    <text x="${x + 12}" y="${y + 120}" font-family="monospace" font-size="8" fill="#64748b">${date}</text>
    <text x="${x + 316}" y="${y + 106}" font-family="monospace" font-size="9" fill="#111">${esc(strings.revLabel)} ${rev}</text>
    <text x="${x + 316}" y="${y + 120}" font-family="monospace" font-size="8" fill="#64748b">${esc(strings.sheetLabel)}</text>
    <text x="${x + TB.w - 12}" y="${y + 120}" font-family="monospace" font-size="16" fill="#111" text-anchor="end">${esc(no)}</text>
  </g>`;
}

// The three-week annotation set: a storey key plan on the drawing sheets, a
// revision cloud over any sheet reissued past its first issue, and the schedule
// table every list sheet prints from.
function keyPlan(plan, strings = stringsFor(), lv = '01') {
  const w = 220;
  const h = 120;
  const x = M + 10;
  const y = SHEET.h - M - h - 10;
  const levels = levelsOf(plan);
  const n = Math.max(...levels, 0) + 1;
  const ph = 16;
  const gap = 7;
  const top = y + 30 + Math.max(0, (h - 40 - (n * ph + (n - 1) * gap)) / 2);
  const pw = 120;
  const px = x + 26;

  const plates = [];
  for (let i = n - 1; i >= 0; i--) {
    const py = top + (n - 1 - i) * (ph + gap);
    const on = levels.includes(i);
    plates.push(`<rect x="${px}" y="${py.toFixed(1)}" width="${pw}" height="${ph}" fill="${on ? '#111' : '#e2e8f0'}" stroke="#111" stroke-width="1"/>`);
    plates.push(`<text x="${(px + pw + 8).toFixed(1)}" y="${(py + ph - 4).toFixed(1)}" font-family="monospace" font-size="8" fill="#475569">${String(i + 1).padStart(2, '0')}</text>`);
  }

  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#94a3b8" stroke-width="1"/>
    <text x="${x + 8}" y="${y + 17}" font-family="monospace" font-size="9" fill="#475569">${esc(strings.keyPlan)}</text>
    <text x="${(x + w - 8).toFixed(1)}" y="${y + 17}" font-family="monospace" font-size="9" fill="#111" text-anchor="end">${esc(lv)}</text>
    ${plates.join('')}
  </g>`;
}

// A scalloped ring bulging outward along its rectangle — the CAD mark that says
// this area changed at this revision, tagged with the revision letter.
export function revisionCloud({ x, y, w, d, rev = 'B', label = 'REVISION' }) {
  const r = 12;
  const edge = (ax, ay, bx, by) => {
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (2 * r)));
    let seg = '';
    for (let i = 1; i <= n; i++) {
      seg += `A ${r} ${r} 0 0 1 ${(ax + (bx - ax) * (i / n)).toFixed(1)} ${(ay + (by - ay) * (i / n)).toFixed(1)} `;
    }
    return seg;
  };
  const path = `M ${x.toFixed(1)} ${y.toFixed(1)} ` +
    edge(x, y, x + w, y) + edge(x + w, y, x + w, y + d) +
    edge(x + w, y + d, x, y + d) + edge(x, y + d, x, y);
  const cx = x + w / 2;
  const cy = y - r - 14;

  return `<g><path d="${path.trim()}" fill="none" stroke="#dc2626" stroke-width="1.2"/>` +
    `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13" fill="#fff" stroke="#dc2626" stroke-width="1.2"/>` +
    `<text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-family="monospace" font-size="11" fill="#dc2626" text-anchor="middle">${esc(rev)}</text>` +
    `<text x="${(cx + 20).toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-family="monospace" font-size="8" fill="#dc2626">${esc(label)}</text></g>`;
}

function revisionMark(rev, strings = stringsFor()) {
  if (!rev || rev === 'A') return '';
  return revisionCloud({ x: M + 40, y: M + 120, w: 300, d: 180, rev, label: strings.revCloud });
}

function scheduleTable({ no, name, title, heading, sub, heads, cols, rows, rev = 'A', strings = stringsFor() }) {
  const x0 = M;
  let y = M + 90;

  const head = heads.map((h, i) => {
    const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
    return `<text x="${x}" y="${y}" font-family="monospace" font-size="10" fill="#111">${esc(h)}</text>`;
  }).join('');

  const body = rows.map((cells) => {
    y += 22;
    return cells.map((c, i) => {
      const x = x0 + cols.slice(0, i).reduce((a, b) => a + b, 0);
      return `<text x="${x}" y="${y}" font-family="monospace" font-size="9" fill="#1e293b">${esc(c)}</text>`;
    }).join('');
  }).join('');

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">${esc(heading)}</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">${esc(sub)}</text>
    ${head}<line x1="${x0}" y1="${y + 6}" x2="${x0 + cols.reduce((a, b) => a + b, 0)}" y2="${y + 6}" stroke="#111" stroke-width="1"/>${body}`;

  return { no, name, title, rev, scale: 1, svg: frame({ no, name, title, scale: 1, date: STAMP, rev, strings }, inner) };
}

function frame({ no, name, title, scale, date, rev, strings }, inner) {
  return G(`<rect width="${SHEET.w}" height="${SHEET.h}" fill="#fff"/>
    <rect x="${M - 26}" y="${M - 26}" width="${SHEET.w - (M - 26) * 2}" height="${SHEET.h - (M - 26) * 2}" fill="none" stroke="#111" stroke-width="1.4"/>
    ${inner}
    ${titleBlock({ no, name, title, scale, date, rev, strings })}`, SHEET.w, SHEET.h);
}

const STAMP = new Date().toISOString().slice(0, 10);

// The sheet the announcement centres on: every discipline on one plate, drawn
// after the resolver has run, with the clashes that survived marked in red and
// the element count this run actually produced (not the ad's 110+).
function coordinationSheet(model, plan, open, rev = 'A', strings = stringsFor(), lv = '01') {
  const { project, s } = makeProjector(plan.bbox);
  const els = model.elements;
  const clashes = [...open].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const heading = fill(strings.coordHeading, { lv });

  const markers = clashes.map((c) => {
    const [x, y] = project(c.at.x, c.at.y);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5" fill="none" stroke="#dc2626" stroke-width="1.6"/>` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="#dc2626"/>`;
  }).join('');

  const legend = [['#111', 'wall / column'], ['#334155', 'partition'], ['#1d4ed8', 'duct'],
    ['#be123c', 'pipe'], ['#0e7490', 'sprinkler'], ['#dc2626', strings.openClashLegend]]
    .map(([c, label], i) => `<rect x="${M + i * 168}" y="${M + 66}" width="10" height="10" fill="${c}"/>` +
      `<text x="${M + i * 168 + 16}" y="${M + 75}" font-family="monospace" font-size="9" fill="#475569">${label}</text>`).join('');

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">${esc(heading)}</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">${esc(fill(strings.coordSub, { els: els.length, open: clashes.length, es: clashes.length === 1 ? '' : 'es' }))}</text>
    ${legend}
    ${drawElements(els, project, s)}
    ${markers}
    ${keyPlan(plan, strings, lv)}
    ${revisionMark(rev, strings)}`;

  return {
    no: 'C-001',
    name: strings.coordName,
    title: heading,
    rev,
    scale: 1 / s,
    svg: frame({ no: 'C-001', name: strings.coordName, title: `${heading} · ${els.length}`, scale: 1 / s, date: STAMP, rev, strings }, inner)
  };
}

function planSheet(model, plan, { no, name, title, include, annotation, rev = 'A', strings = stringsFor(), lv = '01' }) {
  const { project, s } = makeProjector(plan.bbox);
  const els = model.elements.filter((e) => include.includes(e.discipline));
  const inner = drawElements(els, project, s) + annotation(els, project, s) + keyPlan(plan, strings, lv) + revisionMark(rev, strings);
  return { no, name, title, rev, scale: 1 / s, svg: frame({ no, name, title, scale: 1 / s, date: STAMP, rev, strings }, inner) };
}

export function sheets(model, plan, { open = [], revFor = () => 'A', strings = stringsFor(plan.lang) } = {}) {
  const rev = (no) => revFor(no) ?? 'A';
  // The storeys this plate stacks. One storey names itself '01'; a stack names
  // its span, so the sheet set always states the level it documents.
  const lv = levelLabel(levelsOf(plan));
  const out = [];

  out.push(coordinationSheet(model, plan, open, rev('C-001'), strings, lv));

  out.push(planSheet(model, plan, {
    no: 'A-101', name: strings.gaName, title: fill(strings.gaTitle, { lv }), rev: rev('A-101'), strings, lv,
    include: ['archA', 'archB'],
    annotation: (els, project) => {
      const tags = doorTags(els, project);
      return dimensionSet(plan.bbox, plan.gridLines, project, strings) + roomTags(plan.rooms, project) + tags.svg;
    }
  }));

  out.push(planSheet(model, plan, {
    no: 'A-102', name: strings.ceilName, title: fill(strings.ceilTitle, { mm: CEIL_H, lv }), rev: rev('A-102'), strings, lv,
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
    no: 'S-201', name: strings.structName, title: fill(strings.structTitle, { lv }), rev: rev('S-201'), strings, lv,
    include: ['strA', 'strB'],
    annotation: () => ''
  }));

  out.push(planSheet(model, plan, {
    no: 'M-301', name: strings.mepName, title: fill(strings.mepTitle, { lv }), rev: rev('M-301'), strings, lv,
    include: ['mepA', 'mepB'],
    annotation: () => ''
  }));

  out.push(scheduleSheet(model, plan, rev('D-501'), strings, lv));
  out.push(scheduleSheetFor('window', model, plan, rev('W-701'), strings, lv));
  out.push(scheduleSheetFor('finish', model, plan, rev('F-601'), strings, lv));
  out.push(scheduleSheetFor('equipment', model, plan, rev('E-801'), strings, lv));
  return out;
}

function scheduleSheet(model, plan, rev = 'A', strings = stringsFor(), lv = '01') {
  const { rows } = doorSchedule(model.elements, plan);
  return scheduleTable({
    no: 'D-501', name: strings.doorName, title: fill(strings.doorTitle, { lv }), rev, strings,
    heading: fill(strings.doorHeading, { n: rows.length }),
    sub: strings.doorNote,
    heads: strings.doorHeads,
    cols: [70, 260, 150, 130, 130, 150],
    rows: rows.map((r) => [r.tag, r.room, r.size, r.swing, r.rating, r.leaf])
  });
}

// The three depth schedules share one table: a glazing list, a finishes list and
// an equipment list. Each is a straight read of one element family, so its rows
// reconcile to the model one-for-one.
function scheduleSheetFor(kind, model, plan, rev = 'A', strings = stringsFor(), lv = '01') {
  const SPEC = {
    window: {
      no: 'W-701', name: strings.winName, title: strings.winTitle, heading: strings.winHeading,
      sub: strings.winNote, heads: strings.winHeads, cols: [150, 260, 200, 150],
      rows: () => windowSchedule(model.elements).rows.map((r) => [r.ref, r.system, r.size, r.sill])
    },
    finish: {
      no: 'F-601', name: strings.finName, title: strings.finTitle, heading: strings.finHeading,
      sub: strings.finNote, heads: strings.finHeads, cols: [200, 200, 220, 150],
      rows: () => finishSchedule(model.elements, plan).rows.map((r) => [r.room, r.program, r.system, r.area])
    },
    equipment: {
      no: 'E-801', name: strings.equipName, title: strings.equipTitle, heading: strings.equipHeading,
      sub: strings.equipNote, heads: strings.equipHeads, cols: [150, 200, 220, 200],
      rows: () => equipmentSchedule(model.elements).rows.map((r) => [r.ref, r.kind, r.room, r.size])
    }
  }[kind];

  const rows = SPEC.rows();
  return scheduleTable({
    no: SPEC.no, name: SPEC.name, title: fill(SPEC.title, { lv }), rev, strings,
    heading: fill(SPEC.heading, { n: rows.length }),
    sub: SPEC.sub, heads: SPEC.heads, cols: SPEC.cols, rows
  });
}

export function boqSheet(boq, rev = 'A', lang = DEFAULT_LOCALE, lv = '01') {
  const strings = stringsFor(lang);
  const cols = [90, 340, 90, 120, 130];
  const heads = strings.boqHeads;
  const x0 = M;
  let y = M + 90;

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

  const inner = `<text x="${M}" y="${M}" font-family="Georgia, serif" font-size="18" fill="#111">${esc(strings.boqName)}</text>
    <text x="${M}" y="${M + 22}" font-family="monospace" font-size="9" fill="#64748b">${esc(fill(strings.boqNote, { mult: (boq.multiplier ?? 1).toFixed(2) }))}</text>
    ${head}<line x1="${x0}" y1="${y + 6}" x2="${x0 + cols.reduce((a, b) => a + b, 0)}" y2="${y + 6}" stroke="#111" stroke-width="1"/>
    ${body}
    <text x="${x0 + 400}" y="${y + 40}" font-family="monospace" font-size="10" fill="#111">${esc(strings.subtotal)}</text>
    <text x="${x0 + 560}" y="${y + 40}" font-family="monospace" font-size="10" fill="#111" text-anchor="end">${boq.subtotal.toFixed(2)}</text>
    <text x="${x0 + 400}" y="${y + 58}" font-family="monospace" font-size="10" fill="#111">${esc(strings.contingency)}</text>
    <text x="${x0 + 560}" y="${y + 58}" font-family="monospace" font-size="10" fill="#111" text-anchor="end">${boq.contingency.toFixed(2)}</text>
    <text x="${x0 + 400}" y="${y + 82}" font-family="Georgia, serif" font-size="14" fill="#111">${esc(strings.total)}</text>
    <text x="${x0 + 560}" y="${y + 82}" font-family="Georgia, serif" font-size="14" fill="#111" text-anchor="end">${boq.total.toFixed(2)}</text>`;

  return { no: 'Q-401', name: strings.boqName, title: fill(strings.boqTitle, { lv }), rev, scale: 1, svg: frame({ no: 'Q-401', name: strings.boqName, title: fill(strings.boqTitle, { lv }), scale: 1, date: STAMP, rev, strings }, inner) };
}
