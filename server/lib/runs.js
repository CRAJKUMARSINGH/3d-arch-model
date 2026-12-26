// Every run gets an id and a record on disk, so a reloaded page replays the
// stored numbers instead of re-running the pipeline from scratch (B-19).
import { mkdirSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readJson, writeJson } from './fsjson.js';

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
// the numbers a reloaded page needs, not a second copy of the model. What an
// element-level diff does need survives as a light snapshot — an id, its type
// and level, and where its box sits — so two stored runs can be compared
// without re-running the pipeline.
export function record(done) {
  const { model, drawings, ...rest } = done;
  return {
    ...rest,
    snapshot: (model?.elements ?? []).filter((e) => e && e.id).map((e) => ({
      id: e.id, type: e.type, level: e.level ?? 0,
      x: e.aabb.x, y: e.aabb.y, z: e.aabb.z
    })),
    exceptions: Array.isArray(rest.exceptions) ? rest.exceptions.length : rest.exceptions
  };
}

// Two stored runs, compared. Elements are matched by id (the ids are reset per
// run, so a plate re-run keeps them) — an id only in the later run is added,
// only in the earlier is removed, and one that moved box is moved. A clash is
// matched by its service/host pair; one that is gone is resolved, one that is
// new is opened.
export function diff(before, after) {
  const was = new Map((before?.snapshot ?? []).map((e) => [e.id, e]));
  const now = new Map((after?.snapshot ?? []).map((e) => [e.id, e]));

  const added = [], removed = [], moved = [];
  for (const e of now.values()) if (!was.has(e.id)) added.push(e.id);
  for (const e of was.values()) if (!now.has(e.id)) removed.push(e.id);
  for (const e of now.values()) {
    const prev = was.get(e.id);
    if (prev && (prev.x !== e.x || prev.y !== e.y || prev.z !== e.z)) {
      moved.push({ id: e.id, type: e.type, from: { x: prev.x, y: prev.y, z: prev.z }, to: { x: e.x, y: e.y, z: e.z } });
    }
  }
  const byId = (a, b) => a.localeCompare(b, 'en', { numeric: true });

  const key = (c) => `${c.service}|${c.host}`;
  const beforeClashes = new Map((before?.clashesList ?? []).map((c) => [key(c), c]));
  const afterClashes = new Map((after?.clashesList ?? []).map((c) => [key(c), c]));

  const resolved = [], opened = [];
  for (const [k, c] of beforeClashes) if (!afterClashes.has(k)) resolved.push(c);
  for (const [k, c] of afterClashes) if (!beforeClashes.has(k)) opened.push(c);

  return {
    a: before?.id ?? null,
    b: after?.id ?? null,
    elements: {
      added: added.sort(byId),
      removed: removed.sort(byId),
      moved: moved.sort((x, y) => byId(x.id, y.id)),
      before: was.size,
      after: now.size
    },
    clashes: {
      resolved: resolved.sort((x, y) => byId(x.id, y.id)),
      opened: opened.sort((x, y) => byId(x.id, y.id)),
      before: beforeClashes.size,
      after: afterClashes.size
    }
  };
}

export function save(done) {
  const data = { savedAt: new Date().toISOString(), ...record(done) };
  mkdirSync(dir, { recursive: true });
  writeJson(join(dir, `${done.id}.json`), data);
  return data;
}

export function load(id) {
  return readJson(join(dir, `${id}.json`));
}

export function list() {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -'.json'.length)).sort();
}
