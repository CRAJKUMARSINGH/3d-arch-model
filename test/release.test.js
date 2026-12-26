import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const pkg = JSON.parse(read('package.json'));
const readme = read('README.md');
const changelog = read('CHANGELOG.md');

test('the package is released at 1.0.0', () => {
  assert.equal(pkg.version, '1.0.0', 'the release week cuts 1.0.0');
  assert.equal(pkg.private, true, 'the package stays private');
  assert.match(pkg.engines.node, />=20/, 'the engine floor is stated');
});

test('the changelog records the 1.0.0 release', () => {
  assert.match(changelog, /^#\s+Changelog/m, 'the changelog needs its title');
  assert.match(changelog, /##\s+\[?1\.0\.0\]?\s+-\s+\d{4}-\d{2}-\d{2}/, 'the changelog must date the 1.0.0 cut');
  assert.match(changelog, /v1\.0\.0/, 'the changelog must name the tag');
});

test('the readme covers the five things the release has to explain', () => {
  for (const heading of ['Run', 'Sheets', 'Workflows', 'Skills', 'Limits']) {
    assert.match(readme, new RegExp(`^##\\s+${heading}\\b`, 'm'), `the readme must carry a ${heading} section`);
  }
});

test('the readme states how to install, test and start', () => {
  for (const cmd of ['npm install', 'npm test', 'npm start']) {
    assert.ok(readme.includes(cmd), `the readme must show \`${cmd}\``);
  }
});
