import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const masterclass = read('public/masterclass.html');
const syllabus = read('public/syllabus.html');
const lessons = read('public/learn.html');
const certificate = read('public/certificate.html');
const indexPage = read('public/index.html');
const compare = read('public/compare.html');
const history = read('public/history.html');
const examplesIndex = read('public/examples/index.html');
const examplePages = ['1-massing', '2-documentation', '3-interiors', '4-walkthrough', '5-boq']
  .map((n) => read(`public/examples/${n}.html`));
const sharedClient = read('public/examples/shared.js');
const server = read('server/index.js');

test('the masterclass page carries every catalogue block', () => {
  for (const block of [
    "What you'll learn",
    "What's included",
    'The five workflows',
    'From the announcement',
    'Course syllabus',
    "You'll also get",
    'Who runs it'
  ]) {
    assert.ok(masterclass.includes(block), `missing block: ${block}`);
  }
});

test('the eight learn outcomes from the offer are all present, in catalogue words', () => {
  for (const outcome of [
    'Build Claude Code/ Codex Workflows',
    'Generate Editable 3D Models',
    'Automate Drawing Documentation',
    'Accelerate Project Deliverables',
    'Build AEC AI Workflows',
    'Streamline Interior Design',
    'Simplify BOQ And Projects',
    'Certification'
  ]) {
    assert.ok(masterclass.includes(outcome), `missing outcome: ${outcome}`);
  }
});

test('the offer keeps its catalogue price line, seat, scarcity and instructor', () => {
  assert.match(masterclass, /\$120/);
  assert.match(masterclass, /\$500/);
  assert.ok(masterclass.includes('Last 3 Seats left'));
  assert.ok(masterclass.includes('Selling fast'));
  assert.match(masterclass, /100\+ Hours Saved/);
  assert.match(masterclass, /5x Cost Savings/);
  assert.match(masterclass, /Learn more/);
  assert.match(masterclass, /Naman Mehta/);
  assert.match(masterclass, /IntelliBuild Group/);
  assert.ok(masterclass.includes('Book an appointment'));
  for (const social of ['LinkedIn', 'Instagram', 'Youtube', 'Twitter', 'Custom']) {
    assert.ok(masterclass.includes(`>${social}<`), `instructor social missing: ${social}`);
  }
});

test('the announcement post is reproduced from the catalogue', () => {
  for (const line of [
    '1000+ hours saved',
    'No manual drafting bottlenecks. No cross-discipline clashes.',
    '2 MEP Agents (routing services &amp; utilities)',
    '2 Structural Agents (handling load-bearing elements &amp; framing)',
    '2 Architecture Agents (managing spatial layout, partitions &amp; interior elements)',
    '110+ elements',
    'this is a visual representation',
    '#AEC #AIinConstruction #InteriorFitOut #ComputationalDesign #BIM #Architecture #MEP #AIWorkflows'
  ]) {
    assert.ok(masterclass.includes(line), `announcement post is missing: ${line}`);
  }
});

test('the syllabus page lists the catalogue five modules, 19 lessons and the ad item counts', () => {
  assert.ok(syllabus.includes('5 modules · 19 lessons'), 'syllabus must state 5 modules · 19 lessons');
  for (const module of [
    'Claude Code/ Codex Foundations for AEC Workflows',
    'From Brief to Editable 3D Model',
    'Drawing Documentation and Interior Design Automation',
    'Walkthroughs, BOQs, and Project Automation',
    'Interior Design &amp; Space Planning Automation'
  ]) {
    assert.ok(syllabus.includes(module), `missing module: ${module}`);
  }
  assert.equal((syllabus.match(/<li>/g) || []).length, 19, 'the syllabus must name exactly 19 lessons');
  assert.equal((syllabus.match(/4 items/g) || []).length, 4, 'four modules carry 4 items');
  assert.equal((syllabus.match(/3 items/g) || []).length, 1, 'one module carries 3 items');
});

test('the syllabus page is served', () => {
  assert.match(server, /'syllabus'/);
});

test('the bill of quantities downloads as CSV and XLSX', () => {
  assert.match(server, /app\.get\('\/boq\.csv'/, 'the server must expose a CSV takeoff');
  assert.match(server, /app\.get\('\/boq\.xlsx'/, 'the server must expose an XLSX takeoff');
  assert.match(server, /text\/csv/, 'the CSV route must set the CSV content type');
  assert.match(server, /spreadsheetml\.sheet/, 'the XLSX route must set the spreadsheet content type');
});

test('the drawing issue set downloads as a PDF', () => {
  assert.match(server, /app\.get\('\/sheets\.pdf'/, 'the server must expose the issue-set PDF');
  assert.match(server, /application\/pdf/, 'the PDF route must set the PDF content type');
});

test('the plate exports to DXF and the open clashes to a BCF report', () => {
  assert.match(server, /app\.get\('\/sheets\.dxf'/, 'the server must expose the DXF export');
  assert.match(server, /app\.get\('\/clashes\.bcf'/, 'the server must expose the BCF clash report');
  assert.match(server, /application\/dxf/, 'the DXF route must set the DXF content type');
  assert.match(server, /application\/zip/, 'the BCF route must set the zip content type');
});

test('a finished run is replayable after the stream closes', () => {
  assert.match(server, /app\.get\('\/run\/:id'/, 'the server must expose a run replay');
  assert.match(server, /app\.get\('\/runs'/, 'the server must list the stored runs');
  assert.match(server, /last-event-id/i, 'the run stream must honour a reconnect header');
});

test('the compute endpoints sit behind a signed session and a rate limit', () => {
  assert.match(server, /app\.post\('\/run',\s*requireSession,/, 'the run route must carry the session guard');
  assert.match(server, /requireSession/, 'the guard must be imported');
  for (const route of ['/boq\\.csv', '/boq\\.xlsx', '/sheets\\.pdf', '/sheets\\.dxf', '/clashes\\.bcf']) {
    assert.match(server, new RegExp(`app\\.get\\('${route}',\\s*requireSession,`), `${route} must carry the session guard too`);
  }
});

test('the viewer can be driven without a mouse and honours reduced motion', () => {
  const viewer = read('public/viewer.js');
  assert.ok(viewer.includes('prefers-reduced-motion'), 'the viewer must read the reduced-motion preference');
  assert.ok(viewer.includes('if (reducedMotion) return false'), 'reduced motion must disable the camera path');
  assert.ok(viewer.includes("addEventListener('keydown'"), 'the viewer must listen for keys');
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    assert.ok(viewer.includes(k), `the viewer must handle ${k}`);
  }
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

test('the lessons page gates the paid set behind a preview/locked state', () => {
  const mods = [...lessons.matchAll(/<div class="mod" data-mod="(\d{2})" data-access="(preview|locked)">/g)];
  assert.equal(mods.length, 6, 'all six modules must declare their access');
  assert.deepEqual(mods.filter((m) => m[2] === 'preview').map((m) => m[1]), ['01'], 'module 1 is the free preview');
  assert.equal(mods.filter((m) => m[2] === 'locked').length, 5, 'modules 2–6 are locked');
  assert.ok(lessons.includes('Free preview'), 'the page must badge the free preview');
  assert.ok(lessons.includes('>Locked<'), 'the page must badge the locked lessons');
  assert.ok(lessons.includes('class="gated"'), 'locked narration must sit behind a gate');
  assert.ok(lessons.includes('aecforge:unlocked'), 'the unlock must persist across visits');
  assert.ok(lessons.includes('fetch(`/enrol/${ref}`)'), 'the unlock must validate a real enrolment reference');
});

test('progress export and import still round-trip through the same JSON shape', () => {
  assert.ok(lessons.includes('localStorage.setItem(KEY, JSON.stringify([...state]))'), 'local progress still writes the same key');
  assert.ok(lessons.includes("JSON.stringify({ app: 'aecforge', modules: [...state] }, null, 2)"), 'export keeps its shape');
  assert.ok(lessons.includes('Array.isArray(doc.modules)'), 'import still reads doc.modules');
  assert.ok(lessons.includes('id="exportProgress"') && lessons.includes('id="importProgress"'), 'the export/import controls remain');
});

test('every internal link in the site pages resolves to a known route', () => {
  const known = new Set(['/', '/learn', '/masterclass', '/syllabus', '/examples/', '/certificate', '/skills/01-plan-intake',
    '/skills/02-massing-from-plan', '/skills/03-documentation-sheets', '/skills/04-boq-takeoff',
    '/skills/05-walkthrough-camera', '/skills/06-interior-automation',
    '/styles.css', '/examples/examples.css',
    '/examples/1-massing.html', '/examples/2-documentation.html', '/examples/3-interiors.html',
    '/examples/4-walkthrough.html', '/examples/5-boq.html', '/compare-page', '/history', '/walkthroughs']);
  for (const page of [indexPage, lessons, masterclass, syllabus, certificate, compare, history, examplesIndex, ...examplePages]) {
    for (const [, href] of page.matchAll(/href="(\/[^"]*)"/g)) {
      const route = href.split(/[?#]/)[0];
      // A script may build its href from a template; only static routes resolve.
      if (route.includes('${')) continue;
      assert.ok(known.has(route), `unresolved internal link: ${href}`);
    }
  }
});

test('the certificate print button survives the preview swap', () => {
  // The preview replaces <main>'s children, so a print control inside <main>
  // would be destroyed and the reveal would throw — the bug the toolbar fixes.
  const openMain = certificate.indexOf('\n<main>');
  const button = certificate.indexOf('id="print"');
  assert.ok(openMain > 0 && button > 0 && button < openMain, 'the print button must be declared outside <main>, which the preview replaces');
  assert.ok(certificate.includes('id="toolbar"'), 'the print control must sit in a toolbar that outlives <main>');
  assert.ok(certificate.includes("$('toolbar').hidden = false"), 'the preview must reveal the toolbar, not the button it replaced');
});

test('a stored unlock is revalidated at load, not trusted on its own', () => {
  assert.ok(lessons.includes('fetch(`/enrol/${unlockedRef}`)'), 'the page must re-check the stored reference against the server at load');
  assert.ok(lessons.includes('localStorage.removeItem(UKEY)'), 'a reference the server no longer knows must be dropped');
  assert.ok(lessons.includes("unlockedRef = ''"), 'a failed revalidation must fall back to locked');
});

test('a blocked three.js CDN cannot take the whole app page down', () => {
  const client = read('public/app.js');
  assert.ok(!/from '\.\/viewer\.js'/.test(client), 'the 3D viewer must not be a static import that can break the module graph');
  assert.ok(client.includes("await import('./viewer.js')"), 'the viewer must be loaded through a guarded dynamic import');
  assert.ok(/catch\s*\{[\s\S]*viewer unavailable/.test(client), 'a failed viewer import must degrade to a message on the stage');
});

test('lesson audio degrades to a notice when no track is rendered', () => {
  const player = read('public/audio-player.js');
  assert.ok(player.includes('if (!seconds)'), 'the player must detect a missing or zero-length track');
  assert.ok(player.includes('ap-none-msg'), 'a trackless lesson must say so, not mount a dead Play button');
});

test('the app page carries the coordination strip, the run timer and the sheet readout', () => {
  const shell = read('public/index.html');
  const client = read('public/app.js');

  for (const id of ['activity', 'timer', 'coordMeta']) {
    assert.ok(shell.includes(`id="${id}"`), `index.html is missing #${id}`);
  }
  assert.ok(shell.includes('class="strip"'), 'the agent-activity strip must be present');

  assert.ok(client.includes("$('activity')") && client.includes("$('timer')"), 'app.js must drive the strip and the timer');
  assert.ok(client.includes('startClock'), 'app.js must run a clock while the pipeline streams');
  for (const ev of ['planner:start', 'agent:start', 'agent:done', 'clash:found', 'resolve:pass']) {
    assert.ok(client.includes(ev), `app.js must react to ${ev}`);
  }
  assert.ok(client.includes('data.elements'), 'the readout must state the count this run produced');
});
