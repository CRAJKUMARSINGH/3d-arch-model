# 06-interior-automation

Interior automation places furniture, partitions and door swing from room program, so a program change re-furnishes the room instead of waiting for a drafter.

Each program has a kit. Desk and chair runs for office, gondola rows for retail, counter and sink for wet, rack rows for plant, and nothing at all for circulation. Kits are laid out against the long edge of the room polygon with a 900 millimetre circulation strip kept clear.

Partitions are inserted between rooms whose programs differ, and omitted where either side is circulation. A partition is a solid to the resolver, so it takes part in clash checks like a wall.

Door swing follows the smaller room, and leaf width follows the program: 900 millimetres office, 1200 retail, 1000 plant. Fire rating is derived later, on D-501, not here.

Emit doors after partitions settle, or the resolver moves a partition out from under its own door.

Checkpoint: npm test -- test/interiors.test.js. A circulation room must receive no kit.
