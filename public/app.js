import { mount } from './viewer.js';

const AGENTS = [
  ['archA', 'Architecture A', 'retail + atrium'],
  ['archB', 'Architecture B', 'core + BOH'],
  ['strA', 'Structural A', 'west frame'],
  ['strB', 'Structural B', 'east frame'],
  ['mepA', 'MEP A — HVAC', 'supply + sprinkler'],
  ['mepB', 'MEP B — services', 'soil + power']
];

const $ = (id) => document.getElementById(id);
const viewer = mount($('viewer'));
const KEY = 'aecforge:fixture';

let plan = null;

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
  viewer.clearModel();
}

$('run').addEventListener('click', async () => {
  if (!plan) return;
  reset();
  $('run').disabled = true;
  $('runMeta').textContent = 'Running…';

  const res = await fetch('/run', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fixture: plan })
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop();
    for (const frame of frames) {
      const event = /^event: (.+)$/m.exec(frame)?.[1];
      const data = JSON.parse(/^data: (.+)$/m.exec(frame)?.[1] || '{}');
      handle(event, data);
    }
  }
});

function handle(event, data) {
  switch (event) {
    case 'agent:start': $('agent-' + data.key)?.classList.add('run'); break;
    case 'agent:elements':
      document.querySelector(`[data-count="${data.key}"]`).textContent = data.count;
      viewer.addElements(data.batch);
      break;
    case 'agent:done': $('agent-' + data.key)?.classList.replace('run', 'done'); break;
    case 'clash:found':
      $('runMeta').textContent = `${data.count} clashes detected`;
      $('clashes').innerHTML = data.clashes.slice(0, 40)
        .map((c) => `<li><code>${c.id}</code> ${c.serviceType} × ${c.hostType} <em>${c.severity}</em></li>`).join('');
      break;
    case 'resolve:pass':
      $('runMeta').textContent = `pass ${data.pass}: ${data.remaining} open, ${data.actions} moved`;
      break;
    case 'clash:resolved':
      $('runMeta').textContent = `${data.actions.length} resolved, ${data.remaining} open, ${data.exceptions.length} exceptions`;
      break;
    case 'done':
      viewer.setModel({ elements: data.model.elements, clashes: data.clashesList, plan: data.model.plan });
      $('runMeta').textContent = `${data.elements} elements in ${(data.ms / 1000).toFixed(1)}s · ${data.resolved}/${data.clashes} resolved · ${data.open} open`;
      $('boqTotal').textContent = '$' + data.boq.total.toLocaleString();
      $('boq').innerHTML = data.boq.rows
        .map((r) => `<li>${r.code} ${r.desc} — ${r.qty} ${r.unit} @ $${r.rate}</li>`).join('');
      $('sheets').innerHTML = data.drawings
        .map((d) => `<li><a download="${d.name}" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg)}">${d.no} ${d.title}</a></li>`).join('');
      $('play').disabled = false;
      $('run').disabled = false;
      break;
    case 'error':
      $('runMeta').textContent = data.message;
      $('run').disabled = false;
      break;
  }
}

$('play').addEventListener('click', () => viewer.playPath(22));
$('layers').addEventListener('change', () => {
  const visible = {};
  for (const box of $('layers').querySelectorAll('[data-layer]')) visible[box.dataset.layer] = box.checked;
  viewer.setLayers(visible);
  viewer.setClashes($('layers').querySelector('[data-clashes]').checked);
});
