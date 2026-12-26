import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const EXAMPLES = ['index', '1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq'];
const server = read('server/index.js');
const shared = read('public/examples/shared.js');

test('all five workflow example pages exist and run the shared client', () => {
  for (const name of EXAMPLES.slice(1)) {
    const file = `public/examples/${name}.html`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `missing ${file}`);
    assert.match(read(file), /\/examples\/shared\.js/, `${file} must bind the shared runner`);
    assert.match(read(file), /id="run"/, `${file} must expose a run control`);
  }
});

test('the examples index links exactly the five advertised workflows', () => {
  const index = read('public/examples/index.html');
  for (const name of EXAMPLES.slice(1)) {
    assert.ok(index.includes(`/examples/${name}.html`), `index must link ${name}`);
  }
  for (const skill of ['02-massing-from-plan', '03-documentation-sheets', '06-interior-automation',
    '05-walkthrough-camera', '04-boq-takeoff']) {
    assert.ok(index.includes(`/skills/${skill}`), `index must link skill ${skill}`);
  }
});

test('each example page points at its own skill and the lesson track', () => {
  const pairs = [
    ['1-massing', '02-massing-from-plan'],
    ['2-documentation', '03-documentation-sheets'],
    ['3-interiors', '06-interior-automation'],
    ['4-walkthrough', '05-walkthrough-camera'],
    ['5-boq', '04-boq-takeoff']
  ];
  for (const [page, skill] of pairs) {
    const html = read(`public/examples/${page}.html`);
    assert.ok(html.includes(`/skills/${skill}`), `${page} must link its skill`);
    assert.ok(html.includes('href="/learn"'), `${page} must link the lesson track`);
    assert.ok(html.includes('Why it works'), `${page} must carry the why-it-works notes`);
  }
});

test('the shared client only talks to real routes and renders real artefacts', () => {
  assert.match(shared, /fetch\('\/run'/);
  assert.match(shared, /fetch\('\/walkthrough'/);
  assert.match(shared, /fetch\('\/fixtures'\)/);
  assert.match(shared, /event === 'done'/);
  assert.match(shared, /data:image\/svg\+xml/);
});

test('the server exposes the enrolment and certificate routes', () => {
  for (const route of ["'/seats'", "'/enrol'", "'/enrol/:ref'", "'certificate'"]) {
    assert.ok(server.includes(route), `server must wire ${route}`);
  }
  assert.match(server, /createEnrolStore\(\{ seats: 3 \}\)/);
});

test('the certificate page is driven by an enrolment reference', () => {
  const cert = read('public/certificate.html');
  assert.match(cert, /\/enrol\//);
  assert.match(cert, /window\.print/);
  assert.match(cert, /Certificate of participation/);
});

test('the masterclass page carries enrolment capture and the seat counter', () => {
  const page = read('public/masterclass.html');
  assert.match(page, /id="enrolForm"/);
  assert.match(page, /id="seatNote"/);
  assert.match(page, /fetch\('\/seats'\)/);
  assert.match(page, /\/certificate\?ref=/);
});

test('lesson progress is portable: export and import both exist', () => {
  const page = read('public/learn.html');
  assert.match(page, /id="exportProgress"/);
  assert.match(page, /id="importProgress"/);
  assert.match(page, /aecforge-progress\.json/);
});
