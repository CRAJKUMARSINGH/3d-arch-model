import { area, length } from './model.js';
import { routeLength, bendCount } from './route.js';
import { buildXlsx } from './xlsx.js';

export const RATES = {
  slab:       { code: '02.10', desc: 'Suspended slab',            unit: 'm2', rate: 95,  waste: 0.05 },
  wall:       { code: '03.10', desc: 'Blockwork wall',            unit: 'm2', rate: 78,  waste: 0.08 },
  partition:  { code: '03.20', desc: 'Metal stud partition',      unit: 'm2', rate: 62,  waste: 0.08 },
  ceiling:    { code: '05.10', desc: 'Suspended ceiling',         unit: 'm2', rate: 45,  waste: 0.10 },
  finish:     { code: '06.10', desc: 'Floor finish',              unit: 'm2', rate: 38,  waste: 0.12 },
  storefront: { code: '04.10', desc: 'Glazed shopfront',          unit: 'm2', rate: 320, waste: 0.05 },
  duct:       { code: '07.10', desc: 'Supply ductwork',           unit: 'm',  rate: 120, waste: 0.10, maxVelocity: 6 },
  'duct-bend':    { code: '07.20', desc: 'Duct bend',             unit: 'ea', rate: 85,  waste: 0 },
  sprinkler:  { code: '07.40', desc: 'Sprinkler head',            unit: 'ea', rate: 90,  waste: 0.05 },
  pipe:       { code: '08.10', desc: 'Soil and waste pipework',   unit: 'm',  rate: 65,  waste: 0.10 },
  'pipe-bend':    { code: '08.20', desc: 'Pipe bend',             unit: 'ea', rate: 40,  waste: 0 },
  conduit:    { code: '09.10', desc: 'Lighting conduit',          unit: 'm',  rate: 22,  waste: 0.12 },
  'conduit-bend': { code: '09.20', desc: 'Conduit bend',          unit: 'ea', rate: 18,  waste: 0 },
  door:       { code: '10.10', desc: 'Door set',                  unit: 'ea', rate: 480, waste: 0.02 },
  column:     { code: '02.20', desc: 'RC column',                 unit: 'ea', rate: 260, waste: 0.02 },
  beam:       { code: '02.30', desc: 'RC beam',                   unit: 'm',  rate: 210, waste: 0.05 }
};

// Each run type prices its fittings off the same centreline it is measured on.
const BEND_TYPE = { duct: 'duct-bend', pipe: 'pipe-bend', conduit: 'conduit-bend' };

// Every line is split into the material, labour and plant it consumes. The share
// is set by discipline — blockwork is material-heavy, services are labour-heavy,
// and the site preliminaries are almost all supervision and plant.
const COMPOSITION = {
  ARCH: { material: 0.62, labour: 0.30, plant: 0.08 },
  STR:  { material: 0.70, labour: 0.22, plant: 0.08 },
  MEP:  { material: 0.55, labour: 0.35, plant: 0.10 },
  PRELIM: { material: 0.10, labour: 0.65, plant: 0.25 }
};
const DEFAULT_COMPOSITION = { material: 0.60, labour: 0.32, plant: 0.08 };

// Preliminaries are carried as their own percentage line of the measured works.
const PRELIM_CODE = '11.10';
const PRELIM_PCT = 0.07;

const split = (total, comp) => {
  const material = +(total * comp.material).toFixed(2);
  const labour = +(total * comp.labour).toFixed(2);
  return { material, labour, plant: +(total - material - labour).toFixed(2) };
};

const quantity = (e) => {
  const r = RATES[e.type];
  if (r.unit === 'm2') return (e.area ?? area(e.aabb)) / 1e6;
  if (r.unit === 'm') return (e.route ? routeLength(e.route) : length(e.aabb)) / 1000;
  return 1;
};

export function takeoff(elements, { multiplier = 1 } = {}) {
  const lines = new Map();

  const accrue = (discipline, type, qty) => {
    const r = RATES[type];
    if (!r) return;
    const key = `${discipline}|${type}`;
    const line = lines.get(key) || { discipline, type, ...r, qty: 0 };
    line.qty += qty;
    lines.set(key, line);
  };

  for (const e of elements) {
    if (RATES[e.type]) accrue(e.discipline, e.type, quantity(e));

    // Fittings are only charged when there actually is a bend to fabricate, so
    // a plate of straight runs never over-runs on fittings it does not have.
    const bend = BEND_TYPE[e.type];
    if (bend && e.route) {
      const bends = bendCount(e.route);
      if (bends > 0) accrue(e.discipline, bend, bends);
    }
  }

  const items = [...lines.values()].map((l) => {
    const qty = +(l.qty * (1 + l.waste)).toFixed(2);
    const rate = +(l.rate * multiplier).toFixed(2);
    const total = +(qty * rate).toFixed(2);
    const comp = COMPOSITION[l.discipline] ?? DEFAULT_COMPOSITION;
    return { code: l.code, desc: l.desc, discipline: l.discipline, type: l.type, unit: l.unit, qty, rate, ...split(total, comp), total };
  });

  // The preliminaries ride as their own percentage line of the measured works,
  // priced once so the bill reads like the contractor's summary. A plate with
  // nothing measurable carries no preliminaries.
  const works = +items.reduce((s, r) => s + r.total, 0).toFixed(2);
  const prelimAmount = +(works * PRELIM_PCT).toFixed(2);
  if (works > 0) {
    items.push({
      code: PRELIM_CODE,
      desc: 'Preliminaries and site overheads',
      discipline: 'PRELIM',
      type: 'preliminaries',
      unit: '%',
      pct: +(PRELIM_PCT * 100).toFixed(2),
      qty: 1,
      rate: prelimAmount,
      ...split(prelimAmount, COMPOSITION.PRELIM),
      total: prelimAmount
    });
  }

  const rows = items.sort((a, b) => a.code.localeCompare(b.code));

  const subtotal = +rows.reduce((s, r) => s + r.total, 0).toFixed(2);
  const contingency = +(subtotal * 0.1).toFixed(2);
  const roll = (key) => +rows.reduce((s, r) => s + r[key], 0).toFixed(2);

  return {
    rows,
    subtotal,
    preliminaries: { code: PRELIM_CODE, pct: +(PRELIM_PCT * 100).toFixed(2), amount: prelimAmount },
    contingency,
    total: +(subtotal + contingency).toFixed(2),
    material: roll('material'),
    labour: roll('labour'),
    plant: roll('plant'),
    currency: 'USD',
    multiplier
  };
}

const CSV_HEAD = ['CODE', 'DESCRIPTION', 'UNIT', 'QTY', 'RATE', 'MATERIAL', 'LABOUR', 'PLANT', 'TOTAL'];
const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rowCells = (r) => [r.code, r.desc, r.unit, r.qty, r.rate, r.material, r.labour, r.plant, r.total];
const tailRows = (boq) => [
  ['', 'Subtotal (measured works)', '', '', '', '', '', '', boq.subtotal],
  ['', 'Contingency', '%', 10, '', '', '', '', boq.contingency],
  ['', 'Total', '', '', '', '', '', '', boq.total]
];

// B-16: the bill leaves as CSV for a spreadsheet import and as XLSX for a
// workbook, both carrying the same header, lines and total line.
export function toCsv(boq) {
  const lines = [CSV_HEAD, ...boq.rows.map(rowCells), ...tailRows(boq)];
  return lines.map((line) => line.map(csvCell).join(',')).join('\n') + '\n';
}

export function toXlsx(boq) {
  return buildXlsx([CSV_HEAD, ...boq.rows.map(rowCells), ...tailRows(boq)], { sheet: 'BOQ' });
}
