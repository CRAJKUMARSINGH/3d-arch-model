import { mountCaptions } from './audio-player.js';

const AGENTS = [
  ['archA', 'Architecture A', 'retail + atrium'],
  ['archB', 'Architecture B', 'core + BOH'],
  ['strA', 'Structural A', 'west frame'],
  ['strB', 'Structural B', 'east frame'],
  ['mepA', 'MEP A — HVAC', 'supply + sprinkler'],
  ['mepB', 'MEP B — services', 'soil + power']
];

const $ = (id) => document.getElementById(id);
const KEY = 'aecforge:fixture';

// The viewer is the only part of the page that needs the network: three.js is
// pulled from a CDN through the import map. Load it lazily, so that if it fails —
// offline, or a blocked CDN — every other part of the page (agent list, fixture
// picker, run button, sheets, bill) still builds, and the stage says what is
// missing instead of the whole module graph dying on one import.
const NO_VIEWER = {
  clearModel() {}, addElements() {}, setModel() {},
  playPath() { return false; }, setLayers() {}, setClashes() {}
};

let viewer = NO_VIEWER;
try {
  const { mount } = await import('./viewer.js');
  viewer = mount($('viewer'));
} catch {
  const stage = $('viewer');
  if (stage) stage.innerHTML = '<p class="stage-off">3D viewer unavailable — the three.js CDN could not be reached. The pipeline, clashes, sheets, bill and history still run.</p>';
}


// B-23: a visitor who has asked the OS for less motion is not flown through the
// model, and gets no narration over a flight that is not happening.
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let plan = null;
let narration = null;

// The narrated walkthrough: the walk's own cue sheet and the track the renderer
// wrote for this fixture, so the voice and the camera read the same walk.
async function armNarration(fixture) {
  const host = $('walk-captions');
  if (!host || !fixture) return null;
  try {
    const res = await fetch('/audio/manifest.json');
    if (!res.ok) return null;
    const entry = (await res.json()).walkthrough?.[fixture];
    if (!entry?.cues?.length) return null;
    const audio = new Audio(`/audio/walkthrough/${fixture}.wav`);
    const caps = mountCaptions(host, entry.cues);
    audio.addEventListener('timeupdate', () => caps.at(audio.currentTime));
    return { audio, caps, seconds: Number(entry.seconds) || 0 };
  } catch { return null; }
}

$('agents').innerHTML = AGENTS.map(([key, label, scope]) =>
  `<div class="agent" id="agent-${key}"><div><strong>${label}</strong><span class="scope">${scope}</span></div><span class="count" data-count="${key}">0</span></div>`
).join('');

fetch('/workflows').then((r) => r.json()).then((list) => {
  $('wfList').innerHTML = list.map((w) =>
    `<li><b>${w.n}. ${w.name}</b><span>${w.blurb}</span>
     <a href="/learn">lesson</a> <code>${w.skill}</code> <em>${w.sheet}</em></li>`).join('');
});

fetch('/fixtures').then((r) => r.json()).then((list) => {
  $('fixture').innerHTML = list.map((f) => `<option value="${f.id}">${f.label}</option>`).join('');
  const saved = localStorage.getItem(KEY);
  if (saved && list.some((f) => f.id === saved)) $('fixture').value = saved;
  load($('fixture').value);
});

$('fixture').addEventListener('change', () => {
  localStorage.setItem(KEY, $('fixture').value);
  load($('fixture').value);
});

async function load(id) {
  const res = await fetch('/fixtures');
  const list = await res.json();
  if (!list.some((f) => f.id === id)) return;
  plan = id;
  $('planMeta').textContent = list.find((f) => f.id === id).label;
  $('run').disabled = false;
}

function reset() {
  document.querySelectorAll('.agent').forEach((a) => a.classList.remove('run', 'done'));
  document.querySelectorAll('[data-count]').forEach((c) => (c.textContent = '0'));
  for (const id of ['clashes', 'boq', 'sheets']) $(id).innerHTML = '';
  $('boqTotal').textContent = '—';
  $('runMeta').textContent = '';
  $('activity').innerHTML = '';
  $('timer').textContent = '00:00';
  $('coordMeta').textContent = 'Not run yet.';
  narration?.audio.pause();
  narration = null;
  $('walk-captions').innerHTML = '';
  viewer.clearModel();
}

// The coordination strip: one chip per stage event, so the run reads as the
// ad's agent-activity strip, and a clock that starts on run and stops on done.
const clock = (ms) => {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

let ticker = null;
let chips = {};

// A finished run gets a moment: balloons rise over the plate and a wish message
// states what came out, in the run's own numbers. The overlay takes no pointer
// events, so it never blocks a click; reduced motion keeps the message and drops
// the rising balloons, and the wish closes itself so it cannot outstay the run.
function celebrate(summary) {
  const host = document.createElement('div');
  host.className = 'celebrate';
  host.setAttribute('role', 'status');
  const balloons = Array.from({ length: 14 }, (_, i) =>
    `<i style="--x:${(i * 13 + 5) % 94}%;--d:${((i % 6) * 0.4).toFixed(2)}s;--h:${(i * 47) % 360};--s:${(2.6 + (i % 4) * 0.6).toFixed(2)}s"></i>`).join('');
  host.innerHTML = `
    <div class="balloons" aria-hidden="true">${balloons}</div>
    <div class="wish">
      <div class="glyph">🎈</div>
      <h3>Wish granted</h3>
      <p>${summary}</p>
      <button type="button" class="ghost">Close</button>
    </div>`;
  const close = () => host.remove();
  host.querySelector('button').addEventListener('click', close);
  document.body.appendChild(host);
  setTimeout(close, 9000);
}

function chip(key, text, kind = '') {
  let el = chips[key];
  if (!el) {
    el = document.createElement('span');
    el.className = 'chip';
    $('activity').appendChild(el);
    chips[key] = el;
  }
  el.textContent = text;
  el.className = 'chip' + (kind ? ' ' + kind : '');
  return el;
}

function startClock() {
  const t0 = Date.now();
  clearInterval(ticker);
  ticker = setInterval(() => { $('timer').textContent = clock(Date.now() - t0); }, 250);
  return () => { clearInterval(ticker); ticker = null; $('timer').textContent = clock(Date.now() - t0); };
}

// One SSE pass. Returns the last frame id it saw and whether the run finished,
// so the click handler can reconnect and resume from where the stream broke.
async function stream(lastId = 0) {
  const res = await fetch('/run', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(lastId ? { 'last-event-id': String(lastId) } : {})
    },
    body: JSON.stringify({ fixture: plan })
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let id = lastId;
  let finished = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop();
    for (const frame of frames) {
      if (!frame.trim() || frame.startsWith(':')) continue; // keep-alive comment
      const seen = /^id: (\d+)$/m.exec(frame);
      if (seen) id = Number(seen[1]);
      const event = /^event: (.+)$/m.exec(frame)?.[1];
      const data = JSON.parse(/^data: (.+)$/m.exec(frame)?.[1] || '{}');
      if (event === 'done') finished = true;
      handle(event, data);
    }
  }

  return { id, finished };
}

$('run').addEventListener('click', async () => {
  if (!plan) return;
  reset();
  chips = {};
  $('run').disabled = true;
  $('runMeta').textContent = 'Running…';
  const stopClock = startClock();

  let lastId = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { id, finished } = await stream(lastId);
      lastId = id;
      if (finished) break;
      $('runMeta').textContent = `Reconnecting from event ${lastId}…`;
    } catch {
      // A dropped connection: reconnect and resume from the last frame we saw.
    }
  }

  stopClock();
});

function handle(event, data) {
  // The app tour (public/tour.js) follows the run by listening for this. The app
  // is still driven by real clicks and real server events — the tour only watches.
  window.dispatchEvent(new CustomEvent('aecforge:stage', { detail: { event, data } }));
  switch (event) {
    case 'planner:start': chip('plan', '2D → 3D', 'run'); break;
    case 'agent:start':
      $('agent-' + data.key)?.classList.add('run');
      chip(data.key, data.label, 'run');
      break;
    case 'agent:elements':
      document.querySelector(`[data-count="${data.key}"]`).textContent = data.count;
      viewer.addElements(data.batch);
      break;
    case 'agent:done':
      $('agent-' + data.key)?.classList.replace('run', 'done');
      chip(data.key, `${data.label} · ${data.count}`, 'done');
      break;
    case 'clash:found':
      $('runMeta').textContent = `${data.count} clashes detected`;
      chip('clash', `${data.count} clashes`, 'run');
      $('clashes').innerHTML = data.clashes.slice(0, 40)
        .map((c) => `<li><code>${c.id}</code> ${c.serviceType} × ${c.hostType} <em>${c.severity}</em></li>`).join('');
      break;
    case 'resolve:pass':
      $('runMeta').textContent = `pass ${data.pass}: ${data.remaining} open, ${data.actions} moved`;
      chip('pass', `resolve pass ${data.pass}`, 'run');
      break;
    case 'clash:resolved':
      $('runMeta').textContent = `${data.actions.length} resolved, ${data.remaining} open, ${data.exceptions.length} exceptions`;
      break;
    case 'done':
      viewer.setModel({ elements: data.model.elements, clashes: data.clashesList, plan: data.model.plan });
      $('runMeta').textContent = `${data.elements} elements in ${(data.ms / 1000).toFixed(1)}s · ${data.resolved}/${data.clashes} resolved · ${data.open} open`;
      const coord = data.sheets.find((s) => s.no === 'C-001');
      $('coordMeta').textContent = `${coord?.title ?? 'COORDINATION PLAN'} · ${data.elements} elements · ${data.open} open clashes · C-001`;
      chip('done', `${data.elements} elements`, 'done');
      $('boqTotal').textContent = '$' + data.boq.total.toLocaleString();
      $('boq').innerHTML = data.boq.rows
        .map((r) => `<li>${r.code} ${r.desc} — ${r.qty} ${r.unit} @ $${r.rate}</li>`).join('');
      $('sheets').innerHTML = data.drawings
        .map((d) => `<li><a download="${d.name}" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg)}">${d.no} ${d.title}</a></li>`).join('');
      $('play').disabled = false;
      $('run').disabled = false;
      if (!reducedMotion) armNarration(plan).then((n) => { narration = n; });
      celebrate(`${data.elements} elements coordinated · ${data.resolved} of ${data.clashes} clashes resolved · ${data.drawings.length} sheets out · $${data.boq.total.toLocaleString()} measured. Plan in — coordinated model out.`);
      break;
    case 'error':
      $('runMeta').textContent = data.message;
      $('run').disabled = false;
      break;
  }
}

$('play').addEventListener('click', async () => {
  if (!reducedMotion && !narration) narration = await armNarration(plan);
  // Fly the camera for as long as the narration runs, so a caption never outlives
  // the walk it belongs to. With no track, keep the old fixed flight.
  if (!viewer.playPath(narration?.seconds || 22)) return;
  await narration?.audio.play().catch(() => {});
});
$('layers').addEventListener('change', () => {
  const visible = {};
  for (const box of $('layers').querySelectorAll('[data-layer]')) visible[box.dataset.layer] = box.checked;
  viewer.setLayers(visible);
  viewer.setClashes($('layers').querySelector('[data-clashes]').checked);
});
