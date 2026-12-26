---
week: 13
branch: w13-locale
gate: npm test
depends: 12
closes: [B-23, B-24]
---

## Objective

Sheets print in the plan's locale. The viewer orbits on the keyboard and gets out
of the way for a visitor who asked for less motion.

## Test first — `test/locale.test.js`

```js
test('both bundles carry the same keys', () => {
  assert.deepEqual(Object.keys(BUNDLES.en).sort(), Object.keys(BUNDLES.de).sort());
});

test('a German sheet prints German labels', () => {
  const sheet = boqSheet({ rows: [], total: 0 }, 'A', 'de');
  assert.match(sheet.svg, /Mengenermittlung|Leistungsverzeichnis/);
  assert.ok(!/BILL OF QUANTITIES/.test(sheet.svg));
});

test('an unknown locale falls back to the default', () => {
  assert.equal(stringsFor('fr'), BUNDLES[DEFAULT_LOCALE]);
});

test('the viewer orbits on the arrow keys and honours reduced motion', () => {
  const viewer = readFileSync(new URL('../public/viewer.js', import.meta.url), 'utf8');
  assert.ok(viewer.includes("addEventListener('keydown'"));
  assert.ok(viewer.includes('if (reducedMotion) return false'));
});
```

## Files

**`server/lib/i18n.js`**

```js
const KEYS = ['sheet', 'bill', 'quantities', 'rate', 'amount', 'total', 'revision', 'drawn', 'scale', 'project'];
const en = { sheet: 'SHEET', bill: 'BILL OF QUANTITIES', quantities: 'QUANTITIES', rate: 'RATE', amount: 'AMOUNT', total: 'TOTAL', revision: 'REV', drawn: 'DRAWN', scale: 'SCALE', project: 'AEC FORGE' };
const de = { sheet: 'PLAN', bill: 'LEISTUNGSVERZEICHNIS', quantities: 'MENGEN', rate: 'EP', amount: 'BETRAG', total: 'SUMME', revision: 'REV', drawn: 'GEZEICHNET', scale: 'MASSSTAB', project: 'AEC FORGE' };

export const DEFAULT_LOCALE = 'en';
export const locales = () => Object.keys(BUNDLES);
export const BUNDLES = { en, de };
export const stringsFor = (lang) => BUNDLES[lang] ?? BUNDLES[DEFAULT_LOCALE];
export const fill = (tpl, lang, vars) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, stringsFor(lang)[v] ?? v), tpl);
export const KEYS_COUNT = KEYS.length;
```

**`server/lib/drawings.js`** — every label through `fill`, `lang` from `plan.lang` defaulting to `DEFAULT_LOCALE`.

**`public/viewer.js`** — arrow keys orbit, `prefers-reduced-motion` short-circuits `playPath`.

## Gate

`npm test`, then `GET /sheets.pdf?lang=de`.

## Done when

The German set carries no English labels and the keyboard flies the model.
