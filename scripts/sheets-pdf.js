// A dependency-free PDF print pass. The sheet SVGs stay the authored geometry;
// this pass lays each sheet's title block onto its own page so an issue set can
// be printed or emailed as one file. The pages carry real, extractable text.
import { Buffer } from 'node:buffer';

const PAGE = { w: 1587, h: 1123 };

// The PDF text operators are byte-oriented; fold anything outside Latin-1 to an
// ASCII stand-in so extraction stays clean.
const ascii = (s) => String(s ?? '').replace(/[^\x20-\x7e]/g, (c) => ({ '—': '-', '·': '-', '×': 'x', '’': "'", '“': '"', '”': '"' }[c] ?? '?'));

const esc = (s) => ascii(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

const pageContent = (sheet) => {
  const lines = [
    [120, 1000, 20, 'AEC Forge - issue sheet'],
    [120, 960, 12, `SHEET ${sheet.no}   REV ${sheet.rev ?? 'A'}`],
    [120, 936, 12, sheet.name ?? ''],
    [120, 918, 10, sheet.title ?? '']
  ];
  return lines.map(([x, y, size, text]) => `BT /F1 ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc(text)}) Tj ET`).join('\n');
};

// sheets: [{ no, name, title, rev }]. Returns the PDF bytes, one page per sheet.
export function toPdf(sheets) {
  const objects = new Map();
  const pages = sheets.map((sheet, i) => ({ page: 4 + i * 2, content: 5 + i * 2, sheet }));

  objects.set(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objects.set(2, `<< /Type /Pages /Kids [${pages.map((p) => `${p.page} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  objects.set(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');

  for (const { page, content, sheet } of pages) {
    const stream = pageContent(sheet);
    objects.set(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.w} ${PAGE.h}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${content} 0 R >>`);
    objects.set(content, `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
  }

  const max = Math.max(...objects.keys());
  let out = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n';
  const offsets = [];
  for (let i = 1; i <= max; i++) {
    offsets[i] = Buffer.byteLength(out, 'latin1');
    out += `${i} 0 obj\n${objects.get(i)}\nendobj\n`;
  }

  const startxref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${max + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= max; i++) out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${max + 1} /Root 1 0 R >>\nstartxref\n${startxref}\n%%EOF\n`;

  return Buffer.from(out, 'latin1');
}

// Reads a PDF back: how many pages it holds and the text each page prints.
export function readPdf(buf) {
  const text = (Buffer.isBuffer(buf) ? buf : Buffer.from(buf)).toString('latin1');
  const pages = (text.match(/\/Type\s*\/Page(?![sA-Za-z])/g) || []).length;
  const texts = [...text.matchAll(/\(((?:[^()\\]|\\.)*)\)\s*Tj/g)].map((m) => m[1].replace(/\\([()\\])/g, '$1'));
  return { pages, texts };
}
