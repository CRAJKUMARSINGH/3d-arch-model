import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dwgToDxf, dwgToPlan, findConverter } from '../scripts/dwg2dxf.js';

const DXF = `0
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
9000
20
0
10
9000
20
9000
10
0
20
9000
0
TEXT
10
1000
20
1000
1
Retail unit
0
ENDSEC
0
EOF`;

// A converter stub: every real converter is invoked with the DWG path and an
// output path, and writes the DXF there. The stub does the same.
const converting = (dxf) => (_bin, args) => {
  const out = args.find((a) => /\.dxf$/i.test(a));
  writeFileSync(out, dxf);
  return { status: 0, stdout: '', stderr: '' };
};

const withDwg = (fn) => {
  const dir = mkdtempSync(join(tmpdir(), 'dwg-test-'));
  const dwg = join(dir, 'plate.dwg');
  writeFileSync(dwg, 'AC1032 binary stand-in');
  try { return fn(dwg); } finally { rmSync(dir, { recursive: true, force: true }); }
};

test('a DWG round-trips through the converter into the same parsePlan contract', () => {
  withDwg((dwg) => {
    const plan = dwgToPlan(dwg, { bin: 'stub', run: converting(DXF) });
    assert.equal(plan.source, 'dxf');
    assert.equal(plan.rooms.length, 1);
    assert.equal(plan.rooms[0].name, 'Retail unit');
    assert.equal(plan.rooms[0].program, 'retail');
  });
});

test('dwgToDxf returns the converted text', () => {
  withDwg((dwg) => {
    assert.equal(dwgToDxf(dwg, { bin: 'stub', run: converting(DXF) }), DXF);
  });
});

test('a missing converter is a clear error, not a crash', () => {
  assert.throws(() => dwgToDxf('x.dwg', { bin: null }), /converter/i);
});

test('a failed conversion surfaces the exit code and stderr', () => {
  withDwg((dwg) => {
    const failing = () => ({ status: 1, stdout: '', stderr: 'unsupported DWG version' });
    assert.throws(() => dwgToDxf(dwg, { bin: 'stub', run: failing }), /unsupported DWG version/);
  });
});

test('an absent DWG is reported before the converter is called', () => {
  assert.throws(() => dwgToDxf('nope.dwg', { bin: 'stub' }), /not found/i);
});

test('findConverter honours the explicit environment override', () => {
  assert.equal(findConverter({ DWG2DXF_BIN: 'C:/opt/dwg2dxf' }), 'C:/opt/dwg2dxf');
});
