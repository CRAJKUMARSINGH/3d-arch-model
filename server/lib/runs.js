// Every run gets an id and a record on disk, so a reloaded page replays the
// stored numbers instead of re-running the pipeline from scratch (B-19).
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const DEFAULT_DIR = fileURLToPath(new URL('../../runs/', import.meta.url));

let dir = DEFAULT_DIR;
let seq = 0;

export const directory = () => dir;

// Tests point the store at a temp directory; the server keeps the default.
export function use(next) { dir = next ?? DEFAULT_DIR; }

export function reset() { seq = 0; }

const slug = (s) => String(s ?? 'run').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'run';

export function nextId(label) {
  seq += 1;
  return `${slug(label)}-${String(seq).padStart(3, '0')}`;
}

// The heavy geometry and the rendered SVG sheets are dropped: a run record is
// the numbers a reloaded page needs, not a second copy of the model.
export function record(done) {
  const { model, drawings, ...rest } = done;
  return {
    ...rest,
    exceptions: Array.isArray(rest.exceptions) ? rest.exceptions.length : rest.exceptions
  };
}

export function save(done) {
  const data = { savedAt: new Date().toISOString(), ...record(done) };
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${done.id}.json`), JSON.stringify(data, null, 2) + '\n');
  return data;
}

export function load(id) {
  const f = join(dir, `${id}.json`);
  if (!existsSync(f)) return null;
  try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; }
}

export function list() {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -'.json'.length)).sort();
}
