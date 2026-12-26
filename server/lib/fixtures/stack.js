import { room } from './util.js';

// A two-storey stack over one footprint: ground-floor retail with the service
// core, first-floor workplace above. The two storeys are laid out with
// different band depths, so each floor's corridor sits at its own centre — the
// walk can climb between them rather than reading the two as one place.
const W = 48000;

const GROUND = {
  band: 8000,
  north: [
    ['Reception', 'office'],
    ['Unit G2 — fashion', 'retail'],
    ['Unit G3 — homeware', 'retail'],
    ['Unit G4 — electronics', 'retail'],
    ['Stockroom', 'storage'],
    ['Electrical riser', 'plant']
  ],
  south: [
    ['Male toilets', 'wet'],
    ['Female toilets', 'wet'],
    ['Plant room', 'plant'],
    ['Loading bay', 'boh'],
    ['Bin store', 'storage'],
    ['Cleaner store', 'storage']
  ]
};

const UPPER = {
  band: 6000,
  north: [
    ['Open office', 'office'],
    ['Meeting 1', 'office'],
    ['Meeting 2', 'office'],
    ['Staff room', 'boh'],
    ['Records', 'storage'],
    ['Comms room', 'plant']
  ],
  south: [
    ['Studio A', 'office'],
    ['Studio B', 'office'],
    ['Break room', 'wet'],
    ['Store', 'storage'],
    ['Server room', 'plant'],
    ['Cleaners', 'storage']
  ]
};

const VOID = {
  office: 300, retail: 300, wet: 300, storage: 300, boh: 300, circulation: 300,
  plant: 0, atrium: 0
};

const CORR = 3000;

function band(specs, y, depth, side, level) {
  const w = Math.round(W / specs.length);
  return specs.map(([name, program], i) =>
    room(`R-${side}${String(i + 1).padStart(2, '0')}`, name, program, i * w, y, w, depth, { level }));
}

export function stackPlan() {
  const gSouth = GROUND.band + CORR;
  const uSouth = UPPER.band + CORR;

  const rooms = [
    ...band(GROUND.north, 0, GROUND.band, 'GN', 0),
    room('R-GC1', 'Spine corridor', 'circulation', 0, GROUND.band, W, CORR, { level: 0 }),
    ...band(GROUND.south, gSouth, GROUND.band, 'GS', 0),
    ...band(UPPER.north, 0, UPPER.band, 'UN', 1),
    room('R-UC1', 'Gallery corridor', 'circulation', 0, UPPER.band, W, CORR, { level: 1 }),
    ...band(UPPER.south, uSouth, UPPER.band, 'US', 1)
  ];

  rooms.forEach((r) => { r.void = VOID[r.program] ?? 0; });

  const gridLines = [];
  for (let x = 0; x <= W; x += 6000) gridLines.push(x);

  return {
    id: 'STACK-01',
    name: 'Two-storey stack — ground retail, first-floor workplace',
    rooms,
    bbox: { x: 0, y: 0, w: W, d: Math.max(gSouth + GROUND.band, uSouth + UPPER.band) },
    gridLines,
    void: 0,
    rates: { multiplier: 1.3 },
    notes: 'Two storeys over one footprint. Ground retail with the service core; first-floor workplace above. Coordination is per storey.'
  };
}
