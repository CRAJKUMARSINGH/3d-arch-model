// Shared client for the five workflow example pages. Every page runs the real
// pipeline over SSE and renders artefacts from the done payload — no mocks.

const PROGRAM_FILL = {
  office: '#dbeafe', retail: '#dcfce7', wet: '#cffafe', plant: '#fef3c7',
  circulation: '#f1f5f9', storage: '#ede9fe', atrium: '#fee2e2', boh: '#e2e8f0'
};

const TYPE_INK = {
  wall: '#111827', partition: '#334155', column: '#0f172a', beam: '#475569',
  slab: '#94a3b8', door: '#b45309', window: '#0369a1', furniture: '#64748b',
  duct: '#1d4ed8', pipe: '#be123c', conduit: '#a16207', sprinkler: '#0e7490',
  ceiling: '#64748b', finish: '#0f766e', storefront: '#7c2d12'
};

export async function fillFixtures(select) {
  const list = await (await fetch('/fixtures')).json();
  select.innerHTML = list.map((f) => `<option value="${f.id}">${f.label}</option>`).join('');
}

export async function run(fixture = 'demo') {
  const res = await fetch('/run', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fixture })
  });
  if (!res.ok) throw new Error(`run failed (${res.status})`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop();
    for (const frame of frames) {
      const event = /^event: (.+)$/m.exec(frame)?.[1];
      const data = JSON.parse(/^data: (.+)$/m.exec(frame)?.[1] || '{}');
      if (event === 'done') return data;
      if (event === 'error') throw new Error(data.message);
    }
  }
  throw new Error('stream ended without a done event');
}

export async function walkthroughPath(plan = null) {
  const res = await fetch('/walkthrough', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(plan ? { plan } : {})
  });
  if (!res.ok) throw new Error(`walkthrough failed (${res.status})`);
  return res.json();
}

// Plan projection shared by every example: rooms by program, optional element
// overlay filtered by type, optional camera path polyline.
export function planSvg(plan, { elements = [], types = null, path = null, width = 900 } = {}) {
  const b = plan.bbox;
  const pad = 26;
  const s = (width - pad * 2) / b.w;
  const height = Math.round(pad * 2 + b.d * s);
  const X = (x) => pad + (x - b.x) * s;
  const Y = (y) => pad + (y - b.y) * s;
  const parts = [];

  parts.push(`<rect x="${pad}" y="${pad}" width="${(b.w * s).toFixed(1)}" height="${(b.d * s).toFixed(1)}" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/>`);

  for (const g of plan.gridLines || []) {
    if (typeof g === 'number') {
      parts.push(`<line x1="${X(g).toFixed(1)}" y1="${pad}" x2="${X(g).toFixed(1)}" y2="${(pad + b.d * s).toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`);
    }
  }

  for (const r of plan.rooms) {
    const pts = r.poly.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
    parts.push(`<polygon points="${pts}" fill="${PROGRAM_FILL[r.program] || '#f8fafc'}" stroke="#64748b" stroke-width="1"/>`);
  }

  const keep = (types ? elements.filter((e) => types.includes(e.type)) : elements).slice(0, 4000);
  for (const e of keep) {
    const a = e.aabb;
    const ink = TYPE_INK[e.type] || '#94a3b8';
    parts.push(`<rect x="${X(a.x).toFixed(1)}" y="${Y(a.y).toFixed(1)}" width="${Math.max(a.w * s, 1).toFixed(1)}" height="${Math.max(a.d * s, 1).toFixed(1)}" fill="${ink}" fill-opacity="0.5" stroke="${ink}" stroke-width="0.6"/>`);
  }

  for (const r of plan.rooms) {
    const cx = r.poly.reduce((t, p) => t + p.x, 0) / r.poly.length;
    const cy = r.poly.reduce((t, p) => t + p.y, 0) / r.poly.length;
    if (r.area < 6e6) continue;
    const label = `${r.name} · ${r.program}`.slice(0, 34).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    parts.push(`<text x="${X(cx).toFixed(1)}" y="${Y(cy).toFixed(1)}" font-size="11" fill="#334155" text-anchor="middle">${label}</text>`);
  }

  if (path) {
    const pts = path.points.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
    parts.push(`<polyline points="${pts}" fill="none" stroke="#1d4ed8" stroke-width="2.5" stroke-opacity="0.85"/>`);
    path.points.forEach((p, i) => {
      if (i % Math.max(1, Math.round(path.points.length / 24)) === 0) {
        parts.push(`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.5" fill="#1d4ed8"/>`);
      }
    });
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">${parts.join('')}</svg>`;
}

export function sheetFigure(d) {
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg)}`;
  return `<figure>
    <figcaption><b>${d.no} — ${d.name}</b><span>${d.title}</span><a download="${d.no}-${d.name.replace(/\W+/g, '-')}.svg" href="${href}">Download SVG</a></figcaption>
    ${d.svg}
  </figure>`;
}

export function countBy(list, key) {
  return list.reduce((m, x) => ((m[key(x)] = (m[key(x)] || 0) + 1), m), {});
}

export const bind = (render) => {
  const $ = (id) => document.getElementById(id);
  fillFixtures($('fixture'));
  $('run').addEventListener('click', async () => {
    $('run').disabled = true;
    $('meta').textContent = 'Running the six agents over SSE…';
    try {
      const done = await run($('fixture').value);
      $('out').innerHTML = render(done);
      $('meta').textContent =
        `${done.elements} elements · ${done.resolved}/${done.clashes} clashes resolved · ${done.open} open · ${(done.ms / 1000).toFixed(1)}s`;
    } catch (err) {
      $('meta').textContent = err.message;
    } finally {
      $('run').disabled = false;
    }
  });
};
