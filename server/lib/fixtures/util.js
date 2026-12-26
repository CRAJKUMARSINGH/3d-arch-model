// Shared plan-geometry helpers for the fixture builders. Every plate describes a
// room the same way, so the rectangle's corner list and the room record live here
// once rather than being re-declared per fixture.
export const rect = (x, y, w, d) => [
  { x, y }, { x: x + w, y }, { x: x + w, y: y + d }, { x, y: y + d }
];

export const room = (id, name, program, x, y, w, d, extra = {}) => ({
  id,
  name,
  program,
  ...extra,
  poly: rect(x, y, w, d),
  holes: [],
  bbox: { x, y, w, d },
  area: w * d
});
