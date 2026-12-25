# 06 — Interior automation

Workflow three. Furniture, partitions and door swing are placed from room
program, so a program change re-furnishes the room instead of waiting for a
drafter.

## Placement

Each program has a kit: desk and chair runs for `office`, gondola rows for
`retail`, counter and sink for `wet`, rack rows for `plant`, nothing for
`circulation`. Kits are laid out against the room polygon's long edge with a
900 mm circulation strip kept clear.

## Partitions

Partitions are inserted between rooms whose programs differ, and omitted where
either side is `circulation`. A partition is a solid for the resolver, so it
participates in clash checks like a wall.

## Door swing

Swing side follows the room with the smaller area; leaf width follows the
program (900 mm office, 1200 mm retail, 1000 mm plant). Fire rating is derived
on D-501, not here.

## Failure modes

- Furnishing before intake: kits need the polygon, not a bounding box.
- Placing doors on a partition that the resolver later moves: emit doors after
  partitions settle.

## Checkpoint

`npm test -- test/interiors.test.js` — a `circulation` room must receive no kit.
