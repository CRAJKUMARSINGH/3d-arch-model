import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parsePlan, demoPlan } from './lib/plan.js';
import { runPipeline } from './pipeline.js';
import { buildPath } from './lib/walkthrough.js';
import { get as getFixture, list as listFixtures } from './lib/fixtures/index.js';
import { WORKFLOWS } from './lib/workflows.js';
import { createStore as createEnrolStore } from './lib/enrol.js';
import { createProgressStore } from './lib/progress.js';
import { render as renderCertificate } from './lib/certificate.js';
import { compareAll } from '../scripts/compare.js';
import { loadBaseline, saveBaseline, check, tolerance, assertBaselineWritable } from '../scripts/thresholds.js';
import { read as readHistory } from '../scripts/history.js';
import { createRunHub } from './lib/runstream.js';
import { save as saveRun, load as loadRun, list as listRuns, diff as diffRuns } from './lib/runs.js';
import { toCsv, toXlsx } from './lib/boq.js';
import { toDxf } from './lib/dxf-out.js';
import { buildBcf } from './lib/bcf.js';
import { toPdf } from '../scripts/sheets-pdf.js';
import { requireSession } from './lib/auth.js';
import { locales, DEFAULT_LOCALE } from './lib/i18n.js';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '..', 'public');
const audio = join(here, '..', 'audio');
const app = express();

// The offer says "last 3 seats left" — the counter and the certificate read
// from this store until ops raises the cap.
const enrol = createEnrolStore({ seats: 3, file: join(here, '..', 'data', 'enrolments.json') });

// What a learner finished and where the audio stopped, keyed by the enrolment
// reference, so a reload or a restart resumes their place.
const progress = createProgressStore({ file: join(here, '..', 'data', 'progress.json') });

// Runs are journaled per session, so a reconnect resumes the run it already
// started instead of re-running it (and re-saving it) from the top.
const hub = createRunHub();

app.use(express.json({ limit: '2mb' }));
app.use(express.static(pub));
// Rendered lesson audio lives outside public/ (the renderer writes it next to the
// manifest), so it gets its own mount rather than being copied on every run.
app.use('/audio', express.static(audio));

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

// The compute routes cost real CPU, so a signed session cookie gates them and
// each session gets a per-minute run budget.
app.post('/run', requireSession, (req, res) => {
  const plan = req.body.fixture ? getFixture(req.body.fixture) : (req.body.plan ?? demoPlan());
  if (!plan) return res.status(400).json({ error: 'unknown fixture' });

  // A reconnect sends Last-Event-ID; the hub reuses this session's run for the
  // plate and replays only the frames the client has not seen, so the pipeline
  // runs once and `saveRun` fires once.
  const key = `${req.sessionId}:${req.body.fixture ?? 'plan'}`;
  hub.stream(key, res, {
    lastId: Number(req.headers['last-event-id']) || 0,
    run: (emit) => runPipeline(plan, (type, data) => {
      if (type === 'done') saveRun({ ...data, fixture: req.body.fixture ?? null });
      emit(type, data);
    })
  });
});

// A reloaded page replays the run it already paid for instead of re-running it.
app.get('/run/:id', (req, res) => {
  const run = loadRun(req.params.id);
  if (!run) return res.status(404).json({ error: 'unknown run' });
  res.json({ run });
});

// Each stored run is listed with what tells two of them apart — plate, when and
// how big — so a picker can label its options without a second fetch per run.
app.get('/runs', (_, res) => res.json({
  runs: listRuns().map((id) => {
    const run = loadRun(id) ?? {};
    return {
      id,
      fixture: run.fixture ?? null,
      at: run.savedAt ?? null,
      elements: run.elements ?? 0,
      clashes: run.clashes ?? 0,
      resolved: run.resolved ?? 0,
      open: run.open ?? 0,
      total: run.boqTotal ?? 0
    };
  })
}));

// Week 5: two stored runs, compared — added/removed/moved elements and
// resolved/opened clashes — read straight off what each run put on disk.
app.get('/runs/diff', (req, res) => {
  const before = loadRun(String(req.query.a ?? ''));
  const after = loadRun(String(req.query.b ?? ''));
  if (!before || !after) return res.status(404).json({ error: 'unknown run' });
  res.json({ a: before, b: after, diff: diffRuns(before, after) });
});

// The bill of quantities off the same done payload the run streams out, as a
// spreadsheet-ready CSV or a working XLSX. The fixture picks the plate.
const boqFor = async (query) => {
  const plan = query.fixture ? getFixture(query.fixture) : demoPlan();
  if (!plan) throw new Error('unknown fixture');
  return (await runPipeline(plan, () => {})).boq;
};

app.get('/boq.csv', requireSession, async (req, res) => {
  try { res.type('text/csv').send(toCsv(await boqFor(req.query))); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/boq.xlsx', requireSession, async (req, res) => {
  try { res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(toXlsx(await boqFor(req.query))); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

// The drawing issue set printed to a single PDF, one page per sheet number,
// straight off the run's own sheet list. `?lang=` picks the sheet locale.
app.get('/locales', (_, res) => res.json({ locales: locales(), default: DEFAULT_LOCALE }));

app.get('/sheets.pdf', requireSession, async (req, res) => {
  try {
    const plan = req.query.fixture ? getFixture(req.query.fixture) : demoPlan();
    if (!plan) return res.status(400).json({ error: 'unknown fixture' });
    if (req.query.lang && locales().includes(String(req.query.lang))) plan.lang = String(req.query.lang);
    let done = null;
    await runPipeline(plan, (type, data) => { if (type === 'done') done = data; });
    res.type('application/pdf').send(toPdf(done.drawings));
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// Week 2: the plate back out as DXF (the inverse of the planner's DXF import),
// so a plan round-trips through CAD, and the run's open exceptions as a BCF, so
// coordination travels back into a BIM tool.
app.get('/sheets.dxf', requireSession, (req, res) => {
  try {
    const plan = req.query.fixture ? getFixture(req.query.fixture) : demoPlan();
    if (!plan) return res.status(400).json({ error: 'unknown fixture' });
    res.type('application/dxf').send(toDxf(plan));
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/clashes.bcf', requireSession, async (req, res) => {
  try {
    const plan = req.query.fixture ? getFixture(req.query.fixture) : demoPlan();
    if (!plan) return res.status(400).json({ error: 'unknown fixture' });
    let done = null;
    await runPipeline(plan, (type, data) => { if (type === 'done') done = data; });
    res.type('application/zip').send(buildBcf(done.exceptions));
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// Comparing runs every fixture through the whole pipeline, so it costs the same
// CPU as a run and sits behind the same session guard.
app.get('/compare', requireSession, async (_, res) => {
  const rows = await compareAll();
  res.json({ rows, baseline: loadBaseline(), ...check(rows, loadBaseline(), tolerance()) });
});

app.post('/compare/baseline', requireSession, async (_, res) => {
  try {
    assertBaselineWritable();
    res.json({ baseline: saveBaseline(await compareAll()) });
  } catch (err) { res.status(403).json({ error: err.message }); }
});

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

// Learner progress keyed by the enrolment reference: modules finished and the
// audio position per lesson. An unknown reference reads as the empty record.
app.get('/progress/:ref', (req, res) => res.json(progress.get(req.params.ref)));

app.post('/progress/:ref/complete', (req, res) => {
  res.json(progress.complete(req.params.ref, req.body?.lessonId));
});

app.post('/progress/:ref/audio', (req, res) => {
  progress.setAudioPos(req.params.ref, req.body?.lessonId, req.body?.seconds);
  res.json({ ok: true });
});

app.post('/progress/:ref/quiz', (req, res) => {
  res.json(progress.quiz(req.params.ref, req.body?.module, req.body?.score));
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

for (const page of ['learn', 'masterclass', 'syllabus', 'certificate', 'compare', 'history', 'walkthroughs']) {
  app.get(page === 'compare' ? '/compare-page' : `/${page}`, (_, res) => res.sendFile(join(pub, `${page}.html`)));
}

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`AEC Forge on http://localhost:${port}`));
