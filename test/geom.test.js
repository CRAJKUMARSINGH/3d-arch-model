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

// --- B-11: block explode + spline approximation to tolerance ------------------

// A curved shopfront defined once as a block, then placed by an INSERT.
const BLOCK_DXF = (insert) => `0
SECTION
2
BLOCKS
0
BLOCK
2
SHOP
70
0
10
0
20
0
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
ENDBLK
0
ENDSEC
0
SECTION
2
ENTITIES
0
INSERT
2
SHOP
${insert}
0
ENDSEC
0
EOF`;

test('an INSERT explodes its block onto the plate', () => {
  const plan = parsePlan(BLOCK_DXF('10\n50000\n20\n20000'), 'block.dxf');
  assert.equal(plan.rooms.length, 1, 'the referenced block becomes one room');
  const room = plan.rooms[0];
  assert.ok(room.poly.length > 6, 'the block keeps the bulge arc, it is not a box');
  assert.deepEqual(room.poly[0], { x: 50000, y: 20000 }, 'the insert translation moves the block origin');
  assert.equal(room.bbox.x, 50000, 'the block is placed by its insert, not left at the origin');
});

test('an INSERT scale scales the block, and rotation preserves its area', () => {
  const plain = parsePlan(BLOCK_DXF('10\n0\n20\n0'), 'block.dxf').rooms[0];
  const scaled = parsePlan(BLOCK_DXF('10\n0\n20\n0\n41\n2\n42\n2\n50\n90'), 'block.dxf').rooms[0];
  assert.ok(Math.abs(scaled.area / plain.area - 4) < 0.05, 'doubling the insert scale quadruples the area');
});

test('a spline is approximated within its chord tolerance', () => {
  const ctrl = [{ x: 0, y: 0 }, { x: 0, y: 10000 }, { x: 10000, y: 10000 }, { x: 10000, y: 0 }];
  const dense = G.sampleBSpline(ctrl, { tol: 0 });
  const approx = G.sampleBSpline(ctrl, { tol: 50 });

  assert.ok(dense.length > approx.length, 'a coarser tolerance keeps fewer points');
  assert.ok(Math.hypot(approx[0].x - ctrl[0].x, approx[0].y - ctrl[0].y) < 1, 'a clamped spline starts on its first control point');
  const end = approx[approx.length - 1];
  const last = ctrl[ctrl.length - 1];
  assert.ok(Math.hypot(end.x - last.x, end.y - last.y) < 1, 'a clamped spline ends on its last control point');

  const segDist = (p, a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };
  for (const p of dense) {
    let near = Infinity;
    for (let i = 1; i < approx.length; i++) near = Math.min(near, segDist(p, approx[i - 1], approx[i]));
    assert.ok(near <= 50, `every curve sample must stay within tolerance (off by ${near.toFixed(1)})`);
  }
});
