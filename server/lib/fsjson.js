import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// JSON-on-disk, read and written one way everywhere a file is a store — the
// compare baseline, saved runs, the diff tool. A missing or unreadable file
// reads as the caller's fallback rather than throwing; a write is pretty-printed
// with a trailing newline.
export function readJson(file, fallback = null) {
  if (!existsSync(file)) return fallback;
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; }
}

export function writeJson(file, data) {
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}
