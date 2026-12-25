import { area, length } from './model.js';

const RATES = {
  slab:       { code: '02.10', desc: 'Suspended slab',            unit: 'm2', rate: 95,  waste: 0.05 },
  wall:       { code: '03.10', desc: 'Blockwork wall',            unit: 'm2', rate: 78,  waste: 0.08 },
  partition:  { code: '03.20', desc: 'Metal stud partition',      unit: 'm2', rate: 62,  waste: 0.08 },
  ceiling:    { code: '05.10', desc: 'Suspended ceiling',         unit: 'm2', rate: 45,  waste: 0.10 },
  finish:     { code: '06.10', desc: 'Floor finish',              unit: 'm2', rate: 38,  waste: 0.12 },
  storefront: { code: '04.10', desc: 'Glazed shopfront',          unit: 'm2', rate: 320, waste: 0.05 },
  duct:       { code: '07.10', desc: 'Supply ductwork',           unit: 'm',  rate: 120, waste: 0.10 },
  pipe:       { code: '08.10', desc: 'Soil and waste pipework',   unit: 'm',  rate: 65,  waste: 0.10 },
  conduit:    { code: '09.10', desc: 'Lighting conduit',          unit: 'm',  rate: 22,  waste: 0.12 },
  sprinkler:  { code: '07.40', desc: 'Sprinkler head',            unit: 'ea', rate: 90,  waste: 0.05 },
  door:       { code: '10.10', desc: 'Door set',                  unit: 'ea', rate: 480, waste: 0.02 },
  column:     { code: '02.20', desc: 'RC column',                 unit: 'ea', rate: 260, waste: 0.02 },
  beam:       { code: '02.30', desc: 'RC beam',                   unit: 'm',  rate: 210, waste: 0.05 }
};

const quantity = (e) => {
  const r = RATES[e.type];
  if (r.unit === 'm2') return (e.area ?? area(e.aabb)) / 1e6;
  if (r.unit === 'm') return length(e.aabb) / 1000;
  return 1;
};

export function takeoff(elements, { multiplier = 1 } = {}) {
  const lines = new Map();

  for (const e of elements) {
    const r = RATES[e.type];
    if (!r) continue;
    const key = `${e.discipline}|${e.type}`;
    const line = lines.get(key) || { discipline: e.discipline, type: e.type, ...r, qty: 0 };
    line.qty += quantity(e);
    lines.set(key, line);
  }

  const rows = [...lines.values()].map((l) => {
    const qty = +(l.qty * (1 + l.waste)).toFixed(2);
    const rate = +(l.rate * multiplier).toFixed(2);
    return { code: l.code, desc: l.desc, discipline: l.discipline, type: l.type, unit: l.unit, qty, rate, total: +(qty * rate).toFixed(2) };
  }).sort((a, b) => a.code.localeCompare(b.code));

  const subtotal = +rows.reduce((s, r) => s + r.total, 0).toFixed(2);
  const contingency = +(subtotal * 0.1).toFixed(2);

  return { rows, subtotal, contingency, total: +(subtotal + contingency).toFixed(2), currency: 'USD', multiplier };
}
