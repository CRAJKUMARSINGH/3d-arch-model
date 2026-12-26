# 02-massing-from-plan

Massing turns the plate into floors, walls, columns, beams and a grid. It is workflow one of the masterclass, and its job is to be honest about geometry rather than pretty.

The perimeter test is derived from the bounding box, never from room order. One wall is emitted per room edge, keyed by sorted coordinates, so a party wall appears once instead of twice.

Walls extrude 3300, columns use the level height, and beams are drawn 600 deep under the slab. That last detail matters: a beam drawn at slab level silently removes every duct clash beneath it and hides the coordination work the rest of this course is about.

Three failures to watch for: party walls that double up when the dedupe key includes the room id, columns landing in doorways, and storefronts anywhere outside a retail program.

Open the run and inspect the 3D view before you trust the sheets.
