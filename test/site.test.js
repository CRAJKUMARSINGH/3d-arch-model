import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const masterclass = read('public/masterclass.html');
const syllabus = read('public/syllabus.html');
const server = read('server/index.js');

test('the masterclass page carries every catalogue block', () => {
  for (const block of [
    "What you'll learn",
    'What is included',
    'The five workflows',
    'The six agents',
    'Course syllabus',
    "You'll also get",
    'Who runs it'
  ]) {
    assert.ok(masterclass.includes(block), `missing block: ${block}`);
  }
});

test('the seven learn outcomes from the offer are all present', () => {
  for (const outcome of [
    'Build Claude Code &amp; Codex workflows',
    'Generate 3D models',
    'Create project deliverables',
    'Automate drawing documentation',
    'Automate project deliverables',
    'Build AI workflows',
    'Streamline interior design'
  ]) {
    assert.ok(masterclass.includes(outcome), `missing outcome: ${outcome}`);
  }
});

test('the offer keeps its price, seat and instructor', () => {
  assert.match(masterclass, /\$120/);
  assert.match(masterclass, /\$500/);
  assert.match(masterclass, /Last 3 seats left/);
  assert.match(masterclass, /Naman Mehta/);
  assert.match(masterclass, /IntelliBuild Group/);
});

test('the syllabus page lists the five course modules', () => {
  for (const module of [
    'Claude Code &amp; Codex foundations for AEC workflows',
    'From brief to editable 3D model',
    'Drawing documentation and interior design automation',
    'Walkthroughs, BOQ and project tasks',
    'Interior design &amp; space planning automation'
  ]) {
    assert.ok(syllabus.includes(module), `missing module: ${module}`);
  }
});

test('the syllabus page is served', () => {
  assert.match(server, /'syllabus'/);
});

test('every internal link in the two pages resolves to a known route', () => {
  const known = new Set(['/', '/learn', '/masterclass', '/syllabus', '/examples/', '/certificate', '/skills/01-plan-intake',
    '/skills/02-massing-from-plan', '/skills/03-documentation-sheets', '/skills/04-boq-takeoff',
    '/skills/05-walkthrough-camera', '/skills/06-interior-automation']);
  for (const page of [masterclass, syllabus]) {
    for (const [, href] of page.matchAll(/href="(\/[^"]*)"/g)) {
      const route = href.split('?')[0].replace(/\.html$/, '.html');
      assert.ok(known.has(route), `unresolved internal link: ${href}`);
    }
  }
});
