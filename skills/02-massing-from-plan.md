# Skill: massing from plan

**Use when** a rectangular room schedule or DXF region set has to become an
extruded model with walls, structure and ceilings.

## Inputs
- `plan.rooms[]` with `x, y, w, d` in millimetres
- `plan.bbox` for the perimeter test

## Procedure
1. Derive the perimeter test from `bbox`, never from room order.
2. Emit one wall per room edge, keyed by sorted coordinates, so party walls
   appear once.
3. Extrude 3300 for walls, `LEVEL_H` for columns, 600 for beams under the slab.
4. Storefront only where `program === 'retail'`, and always leave a 1000mm door.
5. Ceiling at `CEIL_H`, finish at 10mm, both inset 50mm from the wall face.

## Failure modes
- Double-thickness party walls when the dedupe key includes room id.
- Columns landing in doorways because the grid test ignores openings.
- Beams drawn at slab level, which removes every duct clash and hides real
  coordination work.
