// Server-rendered certificate artefact. One pure function of the enrolment
// record, escaped at the boundary, so a hostile name cannot become markup.

export const COURSE = 'Master Claude Code and Codex in 3 hours for architecture and ID';
export const INSTRUCTOR = 'Naman Mehta';
export const ORG = 'IntelliBuild Group';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function render({ ref, name, email, at } = {}) {
  const issued = String(at ?? '').slice(0, 10);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AEC Forge — certificate ${esc(ref)}</title>
<style>
  :root { --ink:#0f172a; --mut:#64748b; --line:#e2e8f0; --acc:#1d4ed8; }
  * { box-sizing:border-box; }
  body { margin:0; font:16px/1.6 ui-sans-serif, system-ui, sans-serif; color:var(--ink); background:#fff; }
  main { max-width:820px; margin:0 auto; padding:36px 20px 90px; }
  .sheet { border:2px solid var(--ink); padding:56px 48px; text-align:center; border-radius:4px; }
  .brand { font-family:Georgia, serif; font-size:20px; letter-spacing:.04em; }
  .rule { width:120px; height:2px; background:var(--acc); margin:22px auto; }
  h1 { font-family:Georgia, serif; font-size:30px; margin:0 0 6px; }
  .grant { color:#334155; margin:0 0 26px; }
  .name { font-family:Georgia, serif; font-size:34px; border-bottom:1px solid var(--line); display:inline-block; padding:0 26px 8px; margin:0 0 22px; min-width:280px; }
  .course { max-width:560px; margin:0 auto 18px; color:#334155; }
  .instructor { color:#334155; margin:0 0 30px; }
  dl { display:flex; justify-content:center; gap:34px; font-size:13px; color:var(--mut); margin:0; }
  dt { font-weight:600; color:var(--ink); }
  dd { margin:0; font-family:monospace; }
  @media print { body { font-size:14px; } }
</style>
</head>
<body>
<main>
  <div class="sheet">
    <div class="brand">AEC Forge · ${esc(ORG)}</div>
    <div class="rule"></div>
    <h1>Certificate of participation</h1>
    <p class="grant">This certifies that</p>
    <p class="name">${esc(name)}</p>
    <p class="course">attended the three-hour masterclass <b>${esc(COURSE)}</b>, covering the five practical workflows built in this repository.</p>
    <p class="instructor">Instructor: ${esc(INSTRUCTOR)}, ${esc(ORG)}</p>
    <dl>
      <div><dt>Reference</dt><dd>${esc(ref)}</dd></div>
      <div><dt>Contact</dt><dd>${esc(email)}</dd></div>
      <div><dt>Issued</dt><dd>${esc(issued)}</dd></div>
    </dl>
  </div>
</main>
</body>
</html>`;
}
