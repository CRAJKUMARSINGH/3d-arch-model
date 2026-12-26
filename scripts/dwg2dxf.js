// DWG sidecar. Half of the real plan submissions are DWG, which the pure-JS
// intake cannot read. This shells out to an installed converter (LibreDWG's
// `dwg2dxf`, or the ODA File Converter wrapped as a CLI), then hands the DXF
// text straight to the same `parsePlan` the browser upload uses — so a DWG and
// a DXF produce identical plan objects.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parsePlan } from '../server/lib/plan.js';

const CANDIDATES = ['dwg2dxf', 'ODAFileConverter'];

export function findConverter(env = process.env, probe = spawnSync) {
  if (env.DWG2DXF_BIN) return env.DWG2DXF_BIN;
  for (const name of CANDIDATES) {
    const res = probe(name, ['--help'], { encoding: 'utf8' });
    if (!res.error) return name;
  }
  return null;
}

export function dwgToDxf(dwgPath, { bin = findConverter(), run = spawnSync, args, timeout = 60000 } = {}) {
  if (!bin) {
    throw new Error('No DWG converter found. Install LibreDWG (dwg2dxf) or the ODA File Converter, put it on PATH, or set DWG2DXF_BIN / pass { bin }.');
  }
  if (!existsSync(dwgPath)) throw new Error(`DWG not found: ${dwgPath}`);

  const dir = mkdtempSync(join(tmpdir(), 'dwg2dxf-'));
  const out = join(dir, basename(dwgPath).replace(/\.dwg$/i, '') + '.dxf');
  try {
    const argv = args ?? ['-o', out, dwgPath];
    const res = run(bin, argv, { encoding: 'utf8', timeout });
    if (res.error) throw res.error;
    if (res.status !== 0) throw new Error(`DWG conversion failed (exit ${res.status}): ${String(res.stderr ?? '').trim()}`);
    if (!existsSync(out)) throw new Error('DWG conversion produced no DXF.');
    return readFileSync(out, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function dwgToPlan(dwgPath, opts) {
  return parsePlan(dwgToDxf(dwgPath, opts), basename(dwgPath).replace(/\.dwg$/i, '.dxf'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  if (!input) {
    console.error('usage: node scripts/dwg2dxf.js <input.dwg> [output.dxf]');
    process.exit(1);
  }
  const dxf = dwgToDxf(input);
  if (output) writeFileSync(output, dxf);
  else process.stdout.write(dxf);
}
