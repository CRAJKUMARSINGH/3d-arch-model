import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore as createEnrolStore } from '../server/lib/enrol.js';
import { createProgressStore } from '../server/lib/progress.js';
import { render as renderCertificate } from '../server/lib/certificate.js';
import { runPipeline } from '../server/pipeline.js';
import { demoPlan } from '../server/lib/plan.js';
import { list as listFixtures } from '../server/lib/fixtures/index.js';

// Week 14 of the course plan: three personas walk the course end to end and
// between them must touch at least ninety per cent of the learner surface. The
// last assertion is that each journey reaches its goal, so a broken step is a
// dead end the suite catches rather than a learner hitting a blank page.

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const exists = (rel) => existsSync(new URL(`../${rel}`, import.meta.url));

// Every page, skill, example and sheet a learner can reach, plus the enrolment,
// progress and certificate calls the pages make. Each persona records the items
// it used; the union is measured against this list.
const SURFACE = [
  '/', '/learn', '/syllabus', '/examples/', '/masterclass', '/compare-page', '/history', '/walkthroughs', '/certificate',
  '/skills/01-plan-intake', '/skills/02-massing-from-plan', '/skills/03-documentation-sheets',
  '/skills/04-boq-takeoff', '/skills/05-walkthrough-camera', '/skills/06-interior-automation',
  '/examples/1-massing.html', '/examples/2-documentation.html', '/examples/3-interiors.html',
  '/examples/4-walkthrough.html', '/examples/5-boq.html',
  '/styles.css', '/examples/examples.css',
  '/fixtures', '/run', '/seats', '/enrol', '/enrol/:ref',
  '/progress/:ref', '/progress/:ref/complete', '/progress/:ref/audio', '/progress/:ref/quiz', '/certificate/:ref'
];

const PAGES = {
  '/': 'public/index.html',
  '/learn': 'public/learn.html',
  '/syllabus': 'public/syllabus.html',
  '/examples/': 'public/examples/index.html',
  '/masterclass': 'public/masterclass.html',
  '/compare-page': 'public/compare.html',
  '/history': 'public/history.html',
  '/walkthroughs': 'public/walkthroughs.html',
  '/certificate': 'public/certificate.html'
};

const SKILLS = ['01-plan-intake', '02-massing-from-plan', '03-documentation-sheets',
  '04-boq-takeoff', '05-walkthrough-camera', '06-interior-automation'];
const EXAMPLES = ['1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq'];

// Persona 1 — the browser-first visitor with no enrolment: browses everything
// open to them and presses Run once.
async function visitorJourney() {
  const used = [];

  for (const [route, file] of Object.entries(PAGES)) {
    const html = read(file);
    assert.ok(html.includes('<nav aria-label="Primary">'), `${route} lost its navigation landmark`);
    used.push(route);
  }

  assert.match(read('public/styles.css'), /\.skip/, 'the app sheet must style the skip link');
  used.push('/styles.css');
  assert.match(read('public/examples/examples.css'), /\.skip/, 'the examples sheet must style the skip link');
  used.push('/examples/examples.css');

  for (const name of SKILLS) {
    assert.ok(exists(`skills/${name}.md`), `skill ${name} is missing`);
    used.push(`/skills/${name}`);
  }
  for (const n of EXAMPLES) {
    assert.ok(exists(`public/examples/${n}.html`), `example ${n} is missing`);
    used.push(`/examples/${n}.html`);
  }

  assert.ok(listFixtures().length > 0, 'the app must offer fixtures to run');
  used.push('/fixtures');

  // The visitor presses Run and the plate resolves into the numbers the page shows.
  let done = null;
  await runPipeline(demoPlan(), (type, data) => { if (type === 'done') done = data; });
  used.push('/run');
  assert.ok(done.elements > 100, 'the run must build a real model');
  assert.equal(done.sheets.length, 10, 'the run must produce the ten-sheet set');
  assert.ok(done.boq.total > 0, 'the run must price itself');

  // The seat counter and a refused reference: the gate says why, it is not a dead end.
  used.push('/seats');
  assert.deepEqual(createEnrolStore({ seats: 3 }).seatInfo(), { seats: 3, taken: 0, left: 3 });
  used.push('/enrol');
  assert.throws(() => createEnrolStore().enrol({ name: 'Ash', email: 'nope' }), /valid email/);
  used.push('/enrol/:ref');
  assert.equal(createEnrolStore().get('AEF-9999'), null, 'an unknown reference must read as absent');

  return used;
}

// Persona 2 — the enrolled learner: reserves a seat, works through a module and
// earns the certificate. Everything is written to real files so persona 3 can
// prove it survives a restart.
async function learnerJourney() {
  const used = ['/seats', '/enrol'];
  const dir = mkdtempSync(join(tmpdir(), 'persona-'));
  const enrolFile = join(dir, 'enrolments.json');
  const progressFile = join(dir, 'progress.json');

  const enrol = createEnrolStore({ seats: 3, file: enrolFile });
  const rec = enrol.enrol({ name: 'Persona Rao', email: 'persona@rao.com' });
  assert.equal(rec.ref, 'AEF-0001');
  assert.equal(enrol.seatInfo().left, 2, 'the seat must be spent');
  used.push('/enrol/:ref');
  assert.equal(enrol.get(rec.ref).name, 'Persona Rao');

  const progress = createProgressStore({ file: progressFile });
  used.push('/progress/:ref');
  assert.deepEqual(progress.get(rec.ref), { completed: [], audioPos: {}, lastSeen: null });
  used.push('/progress/:ref/complete');
  progress.complete(rec.ref, '1-1-install-and-first-run');
  used.push('/progress/:ref/audio');
  progress.setAudioPos(rec.ref, '1-1-install-and-first-run', 42);
  used.push('/progress/:ref/quiz');
  progress.quiz(rec.ref, '01', 0.66);
  progress.quiz(rec.ref, '01', 0.33); // a worse re-take must not regress the best score
  assert.equal(progress.get(rec.ref).quizzes['01'], 0.66);

  used.push('/certificate/:ref');
  const html = renderCertificate(rec);
  assert.ok(html.includes('Persona Rao') && html.includes(rec.ref), 'the certificate must name the learner and the reference');

  return { used, enrolFile, progressFile, ref: rec.ref };
}

// Persona 3 — the returning learner: new stores over the same files, so a
// restart must lose nothing, and the certificate reopens from the reference.
async function returningJourney(prev) {
  const used = ['/learn', '/enrol/:ref', '/progress/:ref', '/certificate/:ref'];

  const enrol = createEnrolStore({ seats: 3, file: prev.enrolFile });
  const progress = createProgressStore({ file: prev.progressFile });

  assert.equal(enrol.get(prev.ref).name, 'Persona Rao', 'the enrolment must survive a restart');
  const p = progress.get(prev.ref);
  assert.deepEqual(p.completed, ['1-1-install-and-first-run'], 'completed work must survive a restart');
  assert.equal(p.audioPos['1-1-install-and-first-run'], 42, 'the audio position must survive a restart');
  assert.equal(p.quizzes['01'], 0.66, 'the best quiz score must survive a restart');

  assert.ok(renderCertificate(enrol.get(prev.ref)).includes(prev.ref), 'the certificate must reopen from the stored reference');
  assert.ok(read('public/learn.html').includes('id="exportProgress"'), 'the learner must still be able to export progress');

  return used;
}

const visitorUsed = visitorJourney();
const enrolled = learnerJourney();
const returningUsed = enrolled.then((p) => returningJourney(p));

test('persona 1 — the browser-first visitor: pages load and a run resolves', async () => {
  const used = await visitorUsed;
  assert.ok(used.includes('/') && used.includes('/run'), 'the visitor must reach the app shell and a finished run');
});

test('persona 2 — the enrolled learner: seat, progress and certificate', async () => {
  const prev = await enrolled;
  assert.equal(prev.ref, 'AEF-0001');
});

test('persona 3 — the returning learner: nothing is lost across a restart', async () => {
  await enrolled;
  const used = await returningUsed;
  assert.ok(used.includes('/certificate/:ref'), 'the returning learner must reach the certificate');
});

test('three personas cover at least ninety per cent of the learner surface', async () => {
  const used = new Set([
    ...(await visitorUsed),
    ...(await enrolled).used,
    ...(await returningUsed)
  ]);
  const missing = SURFACE.filter((s) => !used.has(s));
  const ratio = (SURFACE.length - missing.length) / SURFACE.length;
  assert.ok(ratio >= 0.9,
    `personas covered ${(ratio * 100).toFixed(0)}% of the surface; untouched: ${missing.join(', ')}`);
});
