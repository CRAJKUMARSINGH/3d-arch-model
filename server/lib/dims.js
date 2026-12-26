import { esc } from './svg.js';
import { stringsFor } from './i18n.js';

const FONT = 'monospace';
const MIN_SEG = 700;
const TICK = 5;

const mm = (n) => String(Math.round(Number(n) || 0));
const stations = (list) => [...new Set(list.map((n) => Math.round(n)))].sort((a, b) => a - b);

export function horizontalChain(list, y, offset, project) {
  const s = stations(list);
  if (s.length < 2) return '';

  const [x0, y0] = project(s[0], y);
  const [x1] = project(s[s.length - 1], y);
  const ty = y0 + offset;
  const parts = [`<line x1="${x0.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#111" stroke-width="0.6"/>`];

  for (const st of s) {
    const [x] = project(st, y);
    parts.push(`<line x1="${x.toFixed(1)}" y1="${(ty - TICK).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(ty + TICK).toFixed(1)}" stroke="#111" stroke-width="0.6"/>`);
  }
  for (let i = 1; i < s.length; i++) {
    const gap = s[i] - s[i - 1];
    if (gap < MIN_SEG) continue;
    const [mx] = project((s[i - 1] + s[i]) / 2, y);
    parts.push(`<text x="${mx.toFixed(1)}" y="${(ty - 4).toFixed(1)}" font-family="${FONT}" font-size="7" fill="#111" text-anchor="middle">${mm(gap)}</text>`);
  }
  return parts.join('');
}

export function verticalChain(list, x, offset, project) {
  const s = stations(list);
  if (s.length < 2) return '';

  const [x0, y0] = project(x, s[0]);
  const [, y1] = project(x, s[s.length - 1]);
  const tx = x0 + offset;
  const parts = [`<line x1="${tx.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#111" stroke-width="0.6"/>`];

  for (const st of s) {
    const [, y] = project(x, st);
    parts.push(`<line x1="${(tx - TICK).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(tx + TICK).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#111" stroke-width="0.6"/>`);
  }
  for (let i = 1; i < s.length; i++) {
    const gap = s[i] - s[i - 1];
    if (gap < MIN_SEG) continue;
    const [, my] = project(x, (s[i - 1] + s[i]) / 2);
    parts.push(`<text x="${tx.toFixed(1)}" y="${my.toFixed(1)}" transform="rotate(-90 ${tx.toFixed(1)} ${my.toFixed(1)})" font-family="${FONT}" font-size="7" fill="#111" text-anchor="middle">${mm(gap)}</text>`);
  }
  return parts.join('');
}

export function dimensionSet(bbox, grid, project, strings = stringsFor()) {
  const xs = stations([bbox.x, ...(grid || []), bbox.x + bbox.w]);
  const ys = stations([bbox.y, bbox.y + bbox.d]);
  const [nx, ny] = project(bbox.x, bbox.y + bbox.d);

  return `<g>
    ${horizontalChain(xs, bbox.y + bbox.d, 34, project)}
    ${horizontalChain(xs, bbox.y, -34, project)}
    ${verticalChain(ys, bbox.x, -34, project)}
    ${verticalChain(ys, bbox.x + bbox.w, 34, project)}
    <text x="${nx.toFixed(1)}" y="${(ny + 58).toFixed(1)}" font-family="${FONT}" font-size="8" fill="#111">${esc(strings.overall)} ${mm(bbox.w)} × ${mm(bbox.d)} mm — ${esc(strings.doNotScale)}</text>
  </g>`;
}

export function roomTags(rooms, project) {
  return rooms.map((r) => {
    const cx = r.poly.reduce((s, p) => s + p.x, 0) / r.poly.length;
    const cy = r.poly.reduce((s, p) => s + p.y, 0) / r.poly.length;
    const [x, y] = project(cx, cy);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="7" fill="#475569" text-anchor="middle">${esc(r.name)}</text>`;
  }).join('');
}

export function doorTags(elements, project) {
  let count = 0;
  const svg = elements.filter((e) => e.type === 'door').map((e) => {
    e.meta = e.meta || {};
    e.meta.tag = `D-${String(++count).padStart(2, '0')}`;

    const leaf = e.meta.leafW || e.aabb.w;
    const [x, y] = project(e.aabb.x + e.aabb.w / 2, e.aabb.y + e.aabb.d / 2);
    const lx = x + 22;
    const ly = y - 18;
    const hex = [[0, -9], [8, -4.5], [8, 4.5], [0, 9], [-8, 4.5], [-8, -4.5]]
      .map(([a, b]) => `${(lx + a).toFixed(1)},${(ly + b).toFixed(1)}`).join(' ');

    return `<g>
      <line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#b45309" stroke-width="0.5"/>
      <polygon points="${hex}" fill="#fff" stroke="#b45309" stroke-width="0.8"/>
      <text x="${lx.toFixed(1)}" y="${(ly + 2.5).toFixed(1)}" font-family="${FONT}" font-size="6" fill="#b45309" text-anchor="middle">${e.meta.tag}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 22).toFixed(1)}" font-family="${FONT}" font-size="7" fill="#b45309" text-anchor="middle">${mm(leaf)}×${mm(e.aabb.h)}</text>
    </g>`;
  }).join('');

  return { count, svg };
}

// Rating by program, ranked so a door across two compartments takes the
// stricter side, never the swing room alone.
const PROGRAM_RATING = { wet: 'FD60S', plant: 'FD60S', storage: 'FD60S', circulation: 'FD30S', boh: 'FD30S' };
const RANK = { FD30: 0, FD30S: 1, FD60: 2, FD60S: 3 };

export function ratingFor(programs = []) {
  return programs.reduce((hi, p) => {
    const r = PROGRAM_RATING[p] || 'FD30';
    return RANK[r] > RANK[hi] ? r : hi;
  }, 'FD30');
}

export function doorSchedule(elements, plan) {
  const byId = new Map((plan.rooms || []).map((r) => [r.id, r]));
  const rows = elements.filter((e) => e.type === 'door').map((e) => {
    const room = byId.get(e.meta?.room);
    const sides = e.meta?.programs ??
      (e.meta?.between ?? []).map((id) => byId.get(id)?.program).filter(Boolean);
    const programs = sides.length ? sides : [room?.program];
    return {
      tag: e.meta?.tag || '—',
      room: e.meta?.room || '—',
      between: e.meta?.between ?? [],
      size: `${mm(e.meta?.leafW || e.aabb.w)} × ${mm(e.aabb.h)}`,
      swing: e.meta?.swing || 'single',
      rating: ratingFor(programs),
      leaf: 'solid core'
    };
  });
  return { count: rows.length, rows };
}

// Glazed openings: a punched window or a glazed shopfront. One row per opening,
// so the schedule reconciles to the model's glazing family exactly.
export function windowSchedule(elements) {
  const rows = elements
    .filter((e) => e.type === 'window' || e.type === 'storefront')
    .map((e) => ({
      ref: e.id,
      room: e.meta?.room || '—',
      system: e.meta?.system || 'glazing',
      size: `${mm(e.aabb.w)} × ${mm(e.aabb.h)}`,
      sill: mm(e.aabb.z)
    }));
  return { count: rows.length, rows };
}

// One line per room's floor finish, named and measured from the model.
export function finishSchedule(elements, plan) {
  const byId = new Map((plan.rooms || []).map((r) => [r.id, r]));
  const rows = elements
    .filter((e) => e.type === 'finish')
    .map((e) => {
      const room = byId.get(e.meta?.room);
      return {
        room: e.meta?.room || room?.name || '—',
        program: room?.program || '—',
        system: e.meta?.system || '—',
        area: mm(((e.area ?? e.aabb.w * e.aabb.d) / 1e6))
      };
    });
  return { count: rows.length, rows };
}

// One line per kit item the interiors pass placed, keyed by its kind.
export function equipmentSchedule(elements) {
  const rows = elements
    .filter((e) => e.type === 'furniture')
    .map((e) => ({
      ref: e.id,
      kind: e.kind || 'unit',
      room: e.meta?.room || '—',
      size: `${mm(e.aabb.w)} × ${mm(e.aabb.d)}`
    }));
  return { count: rows.length, rows };
}
