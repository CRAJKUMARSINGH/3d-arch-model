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

test('the offer page says what the repository is for, and that the lessons are written first', () => {
  const offer = read('public/masterclass.html');
  assert.match(offer, /<h2 id="repoFor">What this repository is for<\/h2>/, 'the positioning box is missing');
  assert.match(offer, />Learning product</, 'the positioning box must name the learning product');
  assert.match(offer, />Reference engine</, 'the positioning box must name the reference engine');
  assert.match(offer, />Masterclass companion</, 'the positioning box must name the masterclass companion');

  assert.match(offer, /class="written-first"/, 'the written-first callout is missing');
  assert.match(offer, /speakers muted/, 'the written-first note must say the course works with speakers muted');
  assert.match(offer, /enhancements, never the lesson/, 'the written-first note must say audio is an enhancement');

  assert.match(offer, /href="\/learn"[^>]*>Open written lessons</, 'the written-lessons CTA is missing');
  assert.match(offer, /href="\/"[^>]*>Open the app</, 'the app CTA is missing');
  assert.match(offer, /<h2>Course syllabus <a class="h-link" href="\/learn">/, 'the syllabus heading must link the written lessons');
  assert.match(offer, /<a class="h-link" href="\/syllabus">/, 'the syllabus heading must link the full syllabus');
  assert.match(offer, /ground truth for rebuilding/, 'the skills section must name the six .md files as ground truth');
});
