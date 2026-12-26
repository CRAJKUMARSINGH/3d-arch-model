import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../weeks/', import.meta.url);
// Weeks are 01…15; 00-index.md is the index, not a week, so it is left out.
const files = readdirSync(dir).filter((f) => /^\d\d-.*\.md$/.test(f) && f !== '00-index.md').sort();
const body = (f) => readFileSync(new URL(f, dir), 'utf8');

test('the weeks run 01 to 15 with no gap', () => {
  assert.deepEqual(files.map((f) => Number(f.slice(0, 2))), Array.from({ length: 15 }, (_, i) => i + 1));
});

test('every backlog item is claimed by exactly one week', () => {
  const claims = new Map();
  for (const f of files) {
    const line = /^closes: (.*)$/m.exec(body(f))?.[1] ?? '';
    for (const [id] of line.matchAll(/B-\d\d/g)) {
      assert.ok(!claims.has(id), `${id} claimed by week ${f} and week ${claims.get(id)}`);
      claims.set(id, f);
    }
  }
  const missing = Array.from({ length: 25 }, (_, i) => `B-${String(i + 1).padStart(2, '0')}`).filter((id) => !claims.has(id));
  assert.deepEqual(missing, [], 'unclaimed backlog items');
});

test('a week carries a gate and a failing test before its code', () => {
  for (const f of files) {
    const text = body(f);
    assert.match(text, /^gate: /m, `${f} has no gate`);
    assert.ok(text.indexOf('## Test first') < text.indexOf('## Files'), `${f} writes code before the test`);
  }
});
