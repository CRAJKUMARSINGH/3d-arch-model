import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parsePlan, demoPlan } from './lib/plan.js';
import { runPipeline } from './pipeline.js';
import { buildPath } from './lib/walkthrough.js';
import { get as getFixture, list as listFixtures } from './lib/fixtures/index.js';
import { WORKFLOWS } from './lib/workflows.js';
import { createStore as createEnrolStore } from './lib/enrol.js';
import { render as renderCertificate } from './lib/certificate.js';
import { compareAll } from '../scripts/compare.js';
import { loadBaseline, saveBaseline, check, tolerance } from '../scripts/thresholds.js';
import { read as readHistory } from '../scripts/history.js';
import { openStream, emitter } from './sse.js';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '..', 'public');
const app = express();

// The offer says "last 3 seats left" — the counter and the certificate read
// from this store until ops raises the cap.
const enrol = createEnrolStore({ seats: 3 });

app.use(express.json({ limit: '2mb' }));
app.use(express.static(pub));

const SKILLS = new Set([
  '01-plan-intake', '02-massing-from-plan', '03-documentation-sheets',
  '04-boq-takeoff', '05-walkthrough-camera', '06-interior-automation'
]);

app.get('/fixtures', (_, res) => res.json(listFixtures()));

app.get('/workflows', (_, res) => res.json(WORKFLOWS));

app.post('/plan/parse', (req, res) => {
  try { res.json(parsePlan(req.body.text, req.body.filename)); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/walkthrough', (req, res) => {
  try { res.json(buildPath(req.body.plan ?? demoPlan())); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/run', async (req, res) => {
  const plan = req.body.fixture ? getFixture(req.body.fixture) : (req.body.plan ?? demoPlan());
  if (!plan) return res.status(400).json({ error: 'unknown fixture' });

  openStream(res);
  const emit = emitter(res);
  try { await runPipeline(plan, emit); }
  catch (err) { emit('error', { message: err.message }); }
  finally { res.end(); }
});

app.get('/compare', async (_, res) => {
  const rows = await compareAll();
  res.json({ rows, baseline: loadBaseline(), ...check(rows, loadBaseline(), tolerance()) });
});

app.post('/compare/baseline', async (_, res) => res.json({ baseline: saveBaseline(await compareAll()) }));

app.get('/history.json', (_, res) => res.json({ history: readHistory(), baseline: loadBaseline() }));

app.get('/seats', (_, res) => res.json(enrol.seatInfo()));

app.post('/enrol', (req, res) => {
  try { res.status(201).json({ record: enrol.enrol(req.body ?? {}) }); }
  catch (err) {
    const status = err.message === 'No seats left.' ? 409 : 400;
    res.status(status).json({ error: err.message });
  }
});

app.get('/enrol/:ref', (req, res) => {
  const record = enrol.get(req.params.ref);
  if (!record) return res.status(404).json({ error: 'unknown enrolment' });
  res.json({ record });
});

app.get('/certificate/:ref', (req, res) => {
  const record = enrol.get(req.params.ref);
  if (!record) return res.status(404).type('html').send('<!doctype html><p>Unknown enrolment reference.</p>');
  res.type('html').send(renderCertificate(record));
});
app.get('/skills/:name', (req, res) => {
  const name = req.params.name.replace(/\.md$/, '');
  if (!SKILLS.has(name)) return res.status(404).type('text').send('Unknown skill');
  res.type('text/markdown').sendFile(join(here, '..', 'skills', `${name}.md`));
});

for (const page of ['learn', 'masterclass', 'syllabus', 'certificate', 'compare', 'history']) {
  app.get(page === 'compare' ? '/compare-page' : `/${page}`, (_, res) => res.sendFile(join(pub, `${page}.html`)));
}

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`AEC Forge on http://localhost:${port}`));
