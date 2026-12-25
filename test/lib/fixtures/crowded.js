// Stress plate. Six metres wide, twenty-two deep, one column line down the
// middle. Both MEP agents and the structural frame all converge on the same
// two-metre throat, so every service competes for the same 2450 mm drop and
// the same free plan space. This is where the move cap, the same-discipline
// check and the exception trail all get exercised at once.

const rect = (x, y, w, d) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + d }, { x, y: y + d }];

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

export const id = 'crowded';
export const label = 'Stress — single throat, three disciplines';

export function build() {
  const rooms = [
    room('R001', 'Retail unit 1', 'retail', 0, 0, 6000, 8000),
    room('R002', 'Concourse corridor', 'circulation', 0, 8000, 6000, 2000),
    room('R003', 'Retail unit 2', 'retail', 0, 10000, 6000, 8000),
    room('R004', 'Plant room', 'plant', 0, 18000, 3000, 4000, { void: 0 }),
    room('R005', 'Back of house', 'boh', 3000, 18000, 3000, 4000, { void: 0 })
  ];

  return {
    id,
    label,
    rooms,
    gridLines: [3000],
    bbox: { x: 0, y: 0, w: 6000, d: 22000 },
    void: 900
  };
}
