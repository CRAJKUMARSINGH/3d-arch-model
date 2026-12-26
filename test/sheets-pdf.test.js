import test from 'node:test';
import assert from 'node:assert/strict';
import { toPdf, readPdf } from '../scripts/sheets-pdf.js';

const SHEETS = [
  { no: 'C-001', name: 'Coordination plan', title: 'Level 01 - coordination plan', rev: 'A' },
  { no: 'A-101', name: 'General arrangement plan', title: 'Level 01 - fit-out', rev: 'A' },
  { no: 'Q-401', name: 'Bill of quantities', title: 'Level 01 - measured', rev: 'B' }
];

// B-17: the issue set prints as one PDF page per sheet number, each page
// carrying the sheet's title block as real, extractable text.
test('the PDF has one page per sheet and prints each title block', () => {
  const { pages, texts } = readPdf(toPdf(SHEETS));
  assert.equal(pages, SHEETS.length);
  for (const s of SHEETS) {
    assert.ok(texts.some((t) => t.includes(`SHEET ${s.no}`)), `${s.no} must be printed`);
  }
  assert.ok(texts.some((t) => t.includes('REV B')), 'the sheet revision must be printed');
});

test('the first page prints a stable title block', () => {
  const { texts } = readPdf(toPdf(SHEETS));
  assert.deepEqual(texts.slice(0, 4), [
    'AEC Forge - issue sheet',
    'SHEET C-001   REV A',
    'Coordination plan',
    'Level 01 - coordination plan'
  ]);
});

test('a non-Latin character is folded so the page text stays extractable', () => {
  const { texts } = readPdf(toPdf([{ no: 'A-101', name: 'GA plan', title: 'Level 01 — fit-out', rev: 'A' }]));
  assert.ok(texts.some((t) => t === 'Level 01 - fit-out'));
});

test('the pipeline issue set prints one PDF page per sheet number', async () => {
  const { runPipeline } = await import('../server/pipeline.js');
  const { get } = await import('../server/lib/fixtures/index.js');

  let done = null;
  await runPipeline(get('demo'), (t, d) => { if (t === 'done') done = d; });

  const { pages, texts } = readPdf(toPdf(done.drawings));
  assert.equal(pages, done.drawings.length);
  assert.deepEqual(done.sheets.map((s) => s.no), ['C-001', 'A-101', 'A-102', 'S-201', 'M-301', 'D-501', 'W-701', 'F-601', 'E-801', 'Q-401']);
  for (const s of done.sheets) assert.ok(texts.some((t) => t.includes(`SHEET ${s.no}`)), `${s.no} must be printed`);
});
