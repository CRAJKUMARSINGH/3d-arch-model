// A scripted tour of the AEC Forge app. It drives the real app — picks the plate,
// presses Run, follows the six agents' own stage events, then flies the
// walkthrough — so what the viewer watches is the software at work, never a mock.

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = (pred, ms = 60000) =>
  new Promise((res, rej) => {
    const t0 = Date.now();
    const tick = () => (pred() ? res() : Date.now() - t0 > ms ? rej(new Error('timeout')) : setTimeout(tick, 100));
    tick();
  });

// One step per thing the app does, so the tour reads as the pipeline itself.
const TOTAL = 9;
const STEPS = [
  'Plan intake',
  'Six agents',
  'Run the coordination',
  'Clash detection',
  'Resolve',
  'Sheets',
  'Bill of quantities',
  'Walkthrough',
  'Plan in, model out'
];

let walkSeconds = 12;

function hit(sel) {
  document.querySelectorAll('.tour-hit').forEach((e) => e.classList.remove('tour-hit'));
  const el = sel && document.querySelector(sel);
  if (el) el.classList.add('tour-hit');
}
function say(text) { $('tourText').textContent = text; }
function step(n) {
  $('tourStep').textContent = `${String(n).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
  $('tourTitle').textContent = STEPS[n - 1];
  [...$('tourDots').children].forEach((d, i) => { d.className = i < n - 1 ? 'done' : i === n - 1 ? 'now' : ''; });
}

// Resolve a stage by its own event, with a timeout so a dropped run cannot hang.
function onStage(pred, ms = 30000) {
  return new Promise((res, rej) => {
    const timer = setTimeout(() => { window.removeEventListener('aecforge:stage', on); rej(new Error('the run stalled')); }, ms);
    function on(e) {
      if (!pred(e.detail)) return;
      clearTimeout(timer);
      window.removeEventListener('aecforge:stage', on);
      res(e.detail);
    }
    window.addEventListener('aecforge:stage', on);
  });
}

async function loadWalk(fixture) {
  try {
    const m = await fetch('/audio/manifest.json').then((r) => r.json());
    const s = Number(m?.walkthrough?.[fixture]?.seconds);
    if (s) walkSeconds = s;
  } catch {}
}

async function tour() {
  await waitFor(() => $('run') && !$('run').disabled && $('fixture').options.length);
  const fixture = $('fixture').value;
  const planLabel = $('planMeta').textContent || fixture;
  await loadWalk(fixture);

  step(1);
  hit('.grid > .col:first-child');
  say(`A single floor plate goes in — ${planLabel}. One 2D plan; nothing is modelled yet.`);
  await wait(3800);

  step(2);
  hit('#agents');
  say('Six agents stand ready on one model: two architecture, two structural, two MEP. They run in parallel.');
  await wait(3200);

  step(3);
  hit('#run');
  say('Press Run. The planner reads the plate, then all six agents build at once — the strip shows each one reporting in.');
  await wait(1600);
  const finished = onStage((d) => d.event === 'done');
  $('run').click();
  hit('.col.wide');

  step(4);
  hit('#clashes');
  say('Every discipline is tested against every other. Clashes are found on an index — thousands of pairs, none by eye.');
  await wait(3600);

  step(5);
  hit('#clashes');
  say('The resolver moves what it can, pass by pass, and records what it cannot. The rest stay open — and stay visible on the plate.');
  const { data: d } = await finished;
  say(`Done in ${(d.ms / 1000).toFixed(1)}s: ${d.elements} elements · ${d.resolved} of ${d.clashes} clashes resolved · ${d.open} left open.`);
  await wait(3600);

  step(6);
  hit('#sheets');
  say(`${d.drawings.length} sheets come out in order — the coordination plate first, then the disciplines and their schedules. Click any one to download it.`);
  await wait(3800);

  step(7);
  hit('#boqTotal');
  say(`And the bill: $${d.boq.total.toLocaleString()}, measured from the geometry and priced off the rate card. Nothing traced by hand.`);
  await wait(3800);

  step(8);
  hit('#play');
  say('Finally, walk it. The camera follows the circulation, and the captions read the same walk the camera does.');
  $('play').click();
  await wait((walkSeconds + 3) * 1000);

  step(9);
  hit(null);
  say('Plan in — a coordinated model, ten sheets and a priced bill out, in one run. That is AEC Forge.');
}

// One dot per step, so the bar shows how far the tour has come.
$('tourDots').innerHTML = STEPS.map(() => '<span></span>').join('');

$('start').addEventListener('click', () => {
  $('gate').classList.add('hide');
  $('tour').classList.add('on');
  tour().catch((err) => say(`Tour stopped: ${err.message}`));
});

$('tourReplay').addEventListener('click', () => location.reload());
