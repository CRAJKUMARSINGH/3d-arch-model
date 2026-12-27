import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// Every page the offer points at. The audit is only as wide as this list, so it
// is written out rather than globbed: a new page has to be added on purpose.
const PAGES = [
  'public/index.html',
  'public/learn.html',
  'public/syllabus.html',
  'public/masterclass.html',
  'public/certificate.html',
  'public/compare.html',
  'public/history.html',
  'public/walkthroughs.html',
  'public/examples/index.html',
  'public/examples/1-massing.html',
  'public/examples/2-documentation.html',
  'public/examples/3-interiors.html',
  'public/examples/4-walkthrough.html',
  'public/examples/5-boq.html'
];

// The css a page actually loads: its own <style> blocks plus every stylesheet it
// links, resolved against public/ (the server's document root).
function cssFor(rel) {
  const html = read(rel);
  let css = '';
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) css += `${m[1]}\n`;
  for (const m of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) {
    if (m[1].startsWith('/')) css += `${read(`public${m[1]}`)}\n`;
  }
  return css;
}

test('every public page ships a skip link that stays parked until focused', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /<a class="skip" href="#main">/, `${page} has no skip link`);
    const css = cssFor(page);
    assert.match(css, /\.skip\s*\{/, `${page} never styles .skip, so the link shows at the top`);
    assert.match(css, /\.skip\s*\{[^}]*left\s*:\s*-9999px/, `${page} .skip is not parked off-canvas`);
    assert.match(css, /\.skip:focus/, `${page} never brings .skip back on focus`);
  }
});

test('every public page states a description a search result can use', () => {
  for (const page of PAGES) {
    const html = read(page);
    const meta = /<meta\s+name="description"\s+content="([^"]+)"/.exec(html)
      ?? /<meta\s+content="([^"]+)"\s+name="description"/.exec(html);
    assert.ok(meta, `${page} has no meta description`);
    assert.ok(meta[1].trim().length >= 30, `${page} description is too thin to mean anything`);
  }
});

test('the offer page keeps every promise the catalogue made', () => {
  const offer = read('public/masterclass.html');
  for (const line of [
    '$120', '$500', 'Last 3 Seats left', 'Selling fast', '100+ Hours Saved',
    '5x Cost Savings', 'Learn more', 'Naman Mehta', 'IntelliBuild Group',
    'Book an appointment', '5 modules · 19 lessons'
  ]) {
    assert.ok(offer.includes(line), `the offer dropped: ${line}`);
  }
});

test('the offer page names its own subject in the description', () => {
  const offer = read('public/masterclass.html');
  const meta = /<meta\s+name="description"\s+content="([^"]+)"/.exec(offer);
  assert.ok(meta, 'the offer page has no meta description');
  assert.match(meta[1], /masterclass/i, 'the offer description must say what the page is');
});
