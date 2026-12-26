import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const readme = [...read('README.md').matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]);
const changelog = read('CHANGELOG.md');

const entries = [...changelog.matchAll(/(?:^|\n)## \[([\d.]+)\][\s\S]*?(?=\n## \[|$)/g)];
const block = (e) => /### Limits\n([\s\S]*?)(?=\n### |\n## |$)/.exec(e[0])?.[1] ?? '';

test('the README is the canonical limit list', () => {
  assert.ok(readme.length >= 7, 'every shipped boundary is a README bullet');
});

test('every release lists every limit, in README order', () => {
  for (const entry of entries) {
    const lines = block(entry).split('\n').filter((l) => /^\d+\. /.test(l));
    assert.equal(lines.length, readme.length, `entry ${entry[1]} lists ${lines.length} of ${readme.length}`);
    readme.forEach((limit, i) => assert.ok(lines[i].includes(limit), `entry ${entry[1]} drifts at ${i + 1}: ${limit}`));
  }
});

test('a struck limit names the release that lifted it', () => {
  for (const entry of entries) {
    for (const line of block(entry).split('\n').filter((l) => /^\d+\. /.test(l))) {
      if (!line.includes('~~')) continue;
      assert.match(line, /— (lifted|closed) here/, `${entry[1]}: struck without a lifter — ${line}`);
      assert.match(line, /B-\d\d/, `${entry[1]}: a lifter must name its backlog item`);
    }
  }
});
