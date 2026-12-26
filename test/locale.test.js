import test from 'node:test';
import assert from 'node:assert/strict';
import { stringsFor, locales, DEFAULT_LOCALE, fill } from '../server/lib/i18n.js';
import { boqSheet } from '../server/lib/drawings.js';

const KEYS = ['sheetLabel', 'revLabel', 'sub', 'subtotal', 'contingency', 'total', 'boqNote'];

test('every locale carries the shared title-block and note keys', () => {
  assert.ok(locales().length >= 2, 'there is more than one bundle');
  assert.ok(locales().includes(DEFAULT_LOCALE));
  for (const l of locales()) {
    const strings = stringsFor(l);
    for (const key of KEYS) {
      assert.equal(typeof strings[key], 'string', `${l} is missing ${key}`);
      assert.notEqual(strings[key], '', `${l}.${key} must not be blank`);
    }
  }
});

test('an unknown locale falls back to English, and fill leaves an unset slot blank', () => {
  assert.deepEqual(stringsFor('xx'), stringsFor(DEFAULT_LOCALE));
  assert.equal(fill('{a} of {b}', { a: 3 }), '3 of ');
});

test('the title block and the bill print in the chosen locale', () => {
  const boq = { rows: [], subtotal: 0, contingency: 0, total: 0, multiplier: 1 };
  const en = boqSheet(boq, 'A', 'en').svg;
  const de = boqSheet(boq, 'A', 'de').svg;

  assert.ok(en.includes(stringsFor('en').total) && en.includes(stringsFor('en').sheetLabel));
  assert.ok(de.includes(stringsFor('de').total), 'the German bill must print its own total label');
  assert.ok(de.includes(stringsFor('de').sheetLabel), 'the German title block must print its own sheet label');
  assert.notEqual(de, en);
});
