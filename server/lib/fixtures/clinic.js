const W = 60000;
const BAND = 13000;
const CORR_Y0 = BAND;
const CORR_Y1 = BAND + 4000;
const DEPTH = CORR_Y1 + BAND;
const ROOM = 10000;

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
  ['Reception', 'office'],
  ['Waiting area', 'circulation'],
  ['Consult 1', 'office'],
  ['Consult 2', 'office'],
  ['Treatment 1', 'wet'],
  ['Treatment 2', 'wet']
];

const SOUTH = [
  ['Records', 'storage'],
  ['Comms room', 'plant'],
  ['Staff room', 'office'],
  ['Clean store', 'storage'],
  ['Consult 3', 'office'],
  ['Consult 4', 'office']
];

function row(specs, y, side) {
  let x = 0;
  return specs.map(([name, program], i) => {
    const r = room(`R-${side}${String(i + 1).padStart(2, '0')}`, name, program, x, y, ROOM, BAND);
    x += ROOM;
    return r;
  });
}

const VOID = {
  exam: 300, treatment: 300, admin: 300, wet: 300, storage: 300, circulation: 300,
  waiting: 0, entrance: 0, imaging: 0, plant: 0
};

export function clinicPlan() {
  const rooms = [
    ...row(NORTH, 0, 'N'),
    room('R-C1', 'Plant riser', 'plant', 0, CORR_Y0, 6000, 4000),
    room('R-C2', 'Spine corridor', 'circulation', 6000, CORR_Y0, W - 12000, 4000),
    room('R-C3', 'Clinical waste', 'storage', W - 6000, CORR_Y0, 6000, 4000),
    ...row(SOUTH, CORR_Y1, 'S')
  ];

  rooms.forEach((r) => { r.void = VOID[r.program] ?? 0; });

  const gridLines = [];
  for (let x = 0; x <= W; x += 6000) gridLines.push(x);

  return {
    id: 'CLINIC-01',
    name: 'Northgate Clinic — Level 02 outpatient',
    rooms,
    bbox: { x: 0, y: 0, w: W, d: DEPTH },
    gridLines,
    void: 0,
    rates: { multiplier: 1.45 },
    notes: 'Outpatient floor. Wet rooms both sides of the spine, plant at both service cores. Treatment rooms take FD60S.'
  };
}
