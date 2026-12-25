const CELL = 2000;

export class GridIndex {
  constructor(cell = CELL) {
    this.cell = cell;
    this.map = new Map();
    this.stats = { inserts: 0, queries: 0, candidates: 0 };
  }

  keysFor(aabb) {
    const keys = [];
    const x0 = Math.floor(aabb.x / this.cell);
    const y0 = Math.floor(aabb.y / this.cell);
    const x1 = Math.floor((aabb.x + aabb.w) / this.cell);
    const y1 = Math.floor((aabb.y + aabb.d) / this.cell);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) keys.push(`${x}:${y}`);
    return keys;
  }

  insert(el) {
    el._keys = this.keysFor(el.aabb);
    for (const key of el._keys) {
      const bucket = this.map.get(key) || new Set();
      bucket.add(el);
      this.map.set(key, bucket);
      this.stats.inserts++;
    }
  }

  remove(el) {
    for (const key of el._keys || []) {
      const bucket = this.map.get(key);
      if (!bucket) continue;
      bucket.delete(el);
      if (!bucket.size) this.map.delete(key);
    }
    el._keys = [];
  }

  refresh(el) {
    this.remove(el);
    this.insert(el);
  }

  query(aabb, filter) {
    const out = new Set();
    this.stats.queries++;
    for (const key of this.keysFor(aabb)) {
      const bucket = this.map.get(key);
      if (!bucket) continue;
      for (const el of bucket) {
        if (out.has(el)) continue;
        if (filter && !filter(el)) continue;
        out.add(el);
        this.stats.candidates++;
      }
    }
    return out;
  }
}
