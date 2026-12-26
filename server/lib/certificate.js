// Server-rendered certificate artefact. The offer promises certification on
// attendance; until the live session exists, an enrolment reference renders
// this document so the promise is demonstrable, not decorative.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
export const COURSE = 'Master Claude Code and Codex in 3 hours for Architecture and ID';
export const INSTRUCTOR = 'Naman Mehta';
export const ORG = 'IntelliBuild Group';
export function render(record) {
  const name = esc(record?.name ?? 'Participant');
  const ref = esc(record?.ref ?? '');
  const email = esc(record?.email ?? '');
  const date = esc(record?.at ? new Date(record.at).toISOString().slice(0, 10) : '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AEC Forge — certificate ${ref}</title>
<style>
  body { margin:0; font:16px/1.6 ui-sans-serif, system-ui, sans-serif; color:#0f172a; background:#f1f5f9; }
  .sheet { max-width:820px; margin:32px auto; background:#fff; border:1px solid #cbd5e1; padding:56px 48px; text-align:center; }
  .sheet small { color:#64748b; letter-spacing:.12em; text-transform:uppercase; }
  h1 { font-family:Georgia, serif; font-size:34px; margin:10px 0 26px; }
  .name { font-family:Georgia, serif; font-size:26px; border-bottom:1px solid #cbd5e1; display:inline-block; padding:0 24px 8px; margin:0 0 20px; }
  dl { display:grid; grid-template-columns:auto auto; gap:6px 18px; justify-content:center; font-size:14px; color:#334155; }
  dt { color:#64748b; text-align:right; } dd { margin:0; text-align:left; }
  @media print { body { background:#fff; } .sheet { border:none; margin:0; } .noprint { display:none; } }
</style>
</head>
<body>
<div class="sheet">
  <small>${esc(ORG)}</small>
  <h1>Certificate of participation</h1>
  <p>This certifies that</p>
  <p class="name">${name}</p>
  <p>reserved a seat in the masterclass<br><b>${esc(COURSE)}</b></p>
  <dl>
    <dt>Enrolment</dt><dd>${ref}</dd>
    <dt>Email</dt><dd>${email}</dd>
    <dt>Reserved</dt><dd>${date}</dd>
    <dt>Instructor</dt><dd>${esc(INSTRUCTOR)}</dd>
  </dl>
  <p class="noprint" style="margin-top:28px;color:#64748b;font-size:13px">Print this sheet, or return with the enrolment reference. Completion is confirmed after the live session.</p>
</div>
</body>
</html>`;
}
