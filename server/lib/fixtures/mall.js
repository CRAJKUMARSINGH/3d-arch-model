const W = 120000;
const BAND = 16000;
const CORR_Y0 = BAND;
const CORR_Y1 = BAND + 8000;
const DEPTH = CORR_Y1 + BAND;
const SHOP = 15000;

const rect = (x, y, w, d) => [
  { x, y }, { x: x + w, y }, { x: x + w, y: y + d }, { x, y: y + d }
];

const room = (id, name, program, x, y, w, d, extra = {}) => ({
  id,
  name,
  program,
  ...extra,
  poly: rect(x, y, w, d),
  holes: [],
  bbox: { x, y, w, d },
  area: w * d
});

const NORTH = [
  ['Food court', 'wet', 2],
  ['Unit N3 — fashion', 'retail', 1],
  ['Unit N4 — fashion', 'retail', 1],
  ['Unit N5 — electronics', 'retail', 1],
  ['Unit N6 — pharmacy', 'retail', 1],
  ['Unit N7 — homeware', 'retail', 1],
  ['Unit N8 — stockroom', 'storage', 1]
];

const SOUTH = [
  ['Plant room', 'plant', 1],
  ['Management office', 'office', 1],
  ['Unit S3 — cafe', 'wet', 1],
  ['Unit S4 — shoes', 'retail', 1],
  ['Unit S5 — accessories', 'retail', 1],
  ['Unit S6 — stockroom', 'storage', 1],
  ['Anchor tenant', 'retail', 2]
];

function row(specs, y, side) {
  const rooms = [];
  let x = 0;

  for (const [name, program, span] of specs) {
    const w = SHOP * span;
    rooms.push(room(`R-${String(rooms.length + 1).padStart(2, '0')}-${side}`, name, program, x, y, w, BAND));
    x += w;
  }

  return rooms;
}

export function mallPlan() {
  const rooms = [
    ...row(NORTH, 0, 'N'),
    room('R-C1', 'WC block', 'wet', 0, CORR_Y0, 8000, 8000),
    room('R-C2', 'Mall corridor', 'circulation', 8000, CORR_Y0, W - 16000, 8000),
    room('R-C3', 'Service lobby', 'storage', W - 8000, CORR_Y0, 8000, 8000),
    ...row(SOUTH, CORR_Y1, 'S')
  ];

  const gridLines = [];
  for (let x = 0; x <= W; x += 8000) gridLines.push(x);

  return {
    id: 'MALL-01',
    name: 'Riverside Mall — Level 01 fit-out',
    rooms,
    bbox: { x: 0, y: 0, w: W, d: DEPTH },
    gridLines,
    void: 900,
    rates: { multiplier: 1.25 },
    notes: 'Level 01 retail plate. Grid at 8000 both ways. Food court and cafe carry wet services; plant room sits at the west service core.'
  };
}
