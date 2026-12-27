import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Week 13 of the course plan is the accessibility pass: every page reachable by
// keyboard, every motion opt-out honoured. These assertions hold the page shells
// to that contract so a later edit cannot quietly drop the affordances.

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const pages = {
  'index.html': read('public/index.html'),
  'walkthroughs.html': read('public/walkthroughs.html'),
  'learn.html': read('public/learn.html'),
  'syllabus.html': read('public/syllabus.html'),
  'masterclass.html': read('public/masterclass.html'),
  'certificate.html': read('public/certificate.html'),
  'compare.html': read('public/compare.html'),
  'history.html': read('public/history.html'),
  'examples/index.html': read('public/examples/index.html'),
  ...Object.fromEntries(['1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq']
    .map((n) => [`examples/${n}.html`, read(`public/examples/${n}.html`)]))
};

test('every page opens with a skip link as its first tab stop', () => {
  for (const [name, html] of Object.entries(pages)) {
    const body = html.indexOf('<body>');
    assert.ok(body >= 0, `${name} has no <body>`);
    const after = html.slice(body + '<body>'.length);
    assert.match(after, /^\s*<a class="skip" href="#main">/, `${name}: the skip link must be the first thing inside <body>`);
  }
});

test('every skip link has a same-page #main target', () => {
  for (const [name, html] of Object.entries(pages)) {
    assert.ok(html.includes('id="main"'), `${name}: the skip link target id="main" is missing`);
    // A link to "/#main" would be an internal route the crawl does not know.
    assert.ok(!html.includes('href="/#main"'), `${name}: the skip link must stay a fragment, not a route`);
  }
});

test('every navigation landmark is labelled', () => {
  for (const [name, html] of Object.entries(pages)) {
    assert.ok(html.includes('<nav'), `${name}: no <nav> landmark`);
    for (const [tag] of html.matchAll(/<nav\b[^>]*>/g)) {
      assert.match(tag, /aria-label="[^"]+"/, `${name}: a <nav> without an aria-label`);
    }
  }
});

test('the course gate announces its state and every quiz score', () => {
  const learn = pages['learn.html'];
  assert.match(learn, /id="gateState"[^>]*role="status"/, 'the unlock status must be a live region');
  assert.ok(learn.includes('aria-describedby="gateHint"'), 'the unlock button must point at its hint');
  assert.equal((learn.match(/data-quiz-score aria-live="polite"/g) || []).length, 6,
    'all six quiz scores must be polite live regions');
});

test('reduced motion is stilled in the shared sheets', () => {
  const css = read('public/styles.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*animation-duration/, 'the app sheet must still animations');
  assert.ok(css.includes('.celebrate .balloons { display: none; }'), 'the balloons must be dropped entirely');
  assert.match(read('public/examples/examples.css'), /@media \(prefers-reduced-motion: reduce\)/, 'the examples sheet must honour reduced motion');
});

test('a visible focus ring is defined where the app is styled', () => {
  assert.match(read('public/styles.css'), /:focus-visible \{ outline:/, 'the app sheet must define a focus ring');
  assert.match(read('public/examples/examples.css'), /:focus-visible \{ outline:/, 'the examples sheet must define a focus ring');
  assert.match(pages['learn.html'], /:focus-visible \{ outline:/, 'the course sheet must define a focus ring');
});
