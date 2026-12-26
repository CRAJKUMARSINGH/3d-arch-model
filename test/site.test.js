import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const masterclass = read('public/masterclass.html');
const syllabus = read('public/syllabus.html');
const lessons = read('public/learn.html');
const certificate = read('public/certificate.html');
const examplesIndex = read('public/examples/index.html');
const examplePages = ['1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq']
  .map((n) => read(`public/examples/${n}.html`));
const sharedClient = read('public/examples/shared.js');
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

test('the examples index links all five workflow demonstrations', () => {
  for (const n of ['1-massing.html', '2-documentation.html', '3-interiors.html', '4-walkthrough.html', '5-boq.html']) {
    assert.ok(examplesIndex.includes(n), `examples index is missing ${n}`);
  }
});
const EXAMPLE_SKILLS = {
  '1-massing': '02-massing-from-plan',
  '2-documentation': '03-documentation-sheets',
  '3-interiors': '06-interior-automation',
  '4-walkthrough': '05-walkthrough-camera',
  '5-boq': '04-boq-takeoff'
};
test('every example page runs the real pipeline and explains itself', () => {
  const names = Object.keys(EXAMPLE_SKILLS);
  assert.equal(examplePages.length, names.length);
  examplePages.forEach((page, i) => {
    const name = names[i];
    assert.ok(page.includes(`from './shared.js'`), `${name} must import the shared pipeline client`);
    assert.ok(page.includes('id="run"') && page.includes('id="fixture"') && page.includes('id="out"'), `${name} needs the shared controls`);
    assert.ok(page.includes('Why it works'), `${name} needs its why-it-works notes`);
    assert.ok(page.includes(`/skills/${EXAMPLE_SKILLS[name]}`), `${name} must link its skill`);
    assert.ok(page.includes('/examples/examples.css'), `${name} must load the example stylesheet`);
  });
});
test('the shared example client keeps its contract with the pages', () => {
  for (const api of ['fillFixtures', 'walkthroughPath', 'planSvg', 'sheetFigure', 'bind']) {
    assert.ok(new RegExp(`export (async )?(function|const) ${api}`).test(sharedClient), `shared.js is missing ${api}`);
  }
  assert.ok(sharedClient.includes('/run'), 'the shared client must call the pipeline');
});
const LESSON_MODULES = ['01-plan-intake', '02-massing-from-plan', '03-documentation-sheets',
  '04-boq-takeoff', '05-walkthrough-camera', '06-interior-automation'];

test('every lesson prints its narration, and the printed text matches its script', () => {
  const flat = (s) => s.replace(/<[^>]+>/g, '').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
  const printed = [...lessons.matchAll(/<div class="narr" data-narration>([\s\S]*?)<\/div>/g)].map((m) => flat(m[1]));
  assert.equal(printed.length, LESSON_MODULES.length, 'one narration block per module');
  LESSON_MODULES.forEach((name, i) => {
    assert.ok(printed[i].length > 300, `${name} narration is too short to teach anything`);
    const script = flat(read(`skills/narration/${name}.md`).replace(/^#.*$/gm, ''));
    assert.equal(printed[i], script, `${name} page narration drifted from skills/narration/${name}.md`);
  });
});

test('every internal link in the site pages resolves to a known route', () => {
  const known = new Set(['/', '/learn', '/masterclass', '/syllabus', '/examples/', '/certificate', '/skills/01-plan-intake',
    '/skills/02-massing-from-plan', '/skills/03-documentation-sheets', '/skills/04-boq-takeoff',
    '/skills/05-walkthrough-camera', '/skills/06-interior-automation',
    '/styles.css', '/examples/examples.css',
    '/examples/1-massing.html', '/examples/2-documentation.html', '/examples/3-interiors.html',
    '/examples/4-walkthrough.html', '/examples/5-boq.html', '/compare-page', '/history']);
  for (const page of [masterclass, syllabus, certificate, examplesIndex, ...examplePages]) {
    for (const [, href] of page.matchAll(/href="(\/[^"]*)"/g)) {
      const route = href.split('?')[0];
      assert.ok(known.has(route), `unresolved internal link: ${href}`);
    }
  }
});
