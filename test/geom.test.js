import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../server/lib/geom.js';
import { parsePlan } from '../server/lib/plan.js';

const FIXTURE = `0
SECTION
2
ENTITIES
0
LWPOLYLINE
70
1
90
4
10
0
20
0
10
8000
20
0
42
0.414213562
10
8000
20
8000
10
0
20
8000
0
LWPOLYLINE
70
1
90
4
10
20000
20
0
10
26000
20
0
10
26000
20
8000
10
20000
20
8000
0
ARC
10
12000
20
4000
40
3000
50
0
51
180
0
TEXT
10
2000
20
2000
1
Curved shop
0
ENDSEC
0
EOF`;

test('flattens a bulge into arc points', () => {
  const pts = G.bulgeToPoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 0.414213562);
  assert.ok(pts.length > 4);
  const radius = Math.hypot(pts[1].x - 5, pts[1].y - 5);
  assert.ok(Math.abs(radius - 7.071) < 0.01);
});

test('RDP keeps corners and drops collinear points', () => {
  const pts = [{ x: 0, y: 0 }, { x: 5, y: 0.5 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.equal(G.simplify(pts, 3).length, 3);
});

test('chains segments into a closed ring only', () => {
  const segs = [
    [{ x: 0, y: 0 }, { x: 1000, y: 0 }],
    [{ x: 1000, y: 0 }, { x: 1000, y: 1000 }],
    [{ x: 1000, y: 1000 }, { x: 0, y: 0 }]
  ];
  assert.equal(G.chainSegments(segs).length, 1);
});

test('shoelace area is orientation independent', () => {
  const poly = [{ x: 0, y: 0 }, { x: 0, y: 1000 }, { x: 1000, y: 1000 }, { x: 1000, y: 0 }];
  assert.equal(G.areaOf(poly), 1e6);
});

test('DXF intake samples arcs and picks up labels', () => {
  const plan = parsePlan(FIXTURE, 'plate.dxf');
  assert.equal(plan.rooms.length, 2);
  assert.ok(plan.rooms.some((r) => r.name === 'Curved shop'));
  assert.ok(plan.rooms.some((r) => r.poly.length > 6));
});

test('circle inside a room becomes a hole', () => {
  const plan = parsePlan(`0\nSECTION\n2\nENTITIES\n0\nLWPOLYLINE\n70\n1\n90\n4\n10\n0\n20\n0\n10\n10000\n20\n0\n10\n10000\n20\n10000\n10\n0\n20\n10000\n0\nCIRCLE\n10\n5000\n20\n5000\n40\n1000\n0\nENDSEC\n0\nEOF`, 'holes.dxf');
  assert.equal(plan.rooms.length, 1);
  assert.equal(plan.rooms[0].holes.length, 1);
});
