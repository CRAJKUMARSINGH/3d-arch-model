---
week: 01
branch: w01-scaffold
gate: npm test
depends: —
closes: —
---

## Objective

A server that serves a page and lists plans. Nothing computes yet.

## Test first — `test/site.test.js`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const server = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');

test('the shell and the fixture list are both served', () => {
  assert.match(server, /app\.get\('\/fixtures'/);
  assert.match(server, /express\.static/);
  assert.ok(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').includes('id="fixture"'));
});
```

## Files

**`package.json`** — `"type": "module"`, `"start": "node server/index.js"`, `"test": "node --test test/"`, dependency `express`.

**`server/index.js`**

```js
import express from 'express';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { list } from './lib/fixtures/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(join(here, '..', 'public')));
app.get('/fixtures', (_, res) => res.json(list()));
app.listen(process.env.PORT || 3000, () => console.log('AEC Forge up'));
```

**`server/lib/fixtures/index.js`** — `export const list = () => [{ id: 'demo', label: 'Demo plate' }]`.

**`public/index.html`** — a bar, a `<select id="fixture">`, an empty `<div id="viewer">`, a `<button id="run" disabled>`.

## Gate

`npm test` green, `npm start`, `/` renders, `/fixtures` returns the list.

## Done when

The page loads with an empty select and no console errors.
