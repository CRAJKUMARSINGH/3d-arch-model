// B-24: the drawing set is not English-only. Everything a sheet prints that a
// reader outside the UK has to parse — title block labels, sheet titles, the
// dimension note, the schedule heads and the summary labels — comes from a
// locale bundle. Geometry, codes and quantities are locale-free on purpose.

export const DEFAULT_LOCALE = 'en';

const BUNDLES = {
  en: {
    sub: 'Six-agent fit-out pipeline',
    revLabel: 'REV',
    sheetLabel: 'SHEET',
    scaleLabel: '1:',
    coordHeading: 'LEVEL 01 — COORDINATION PLAN',
    coordName: 'Coordination plan',
    coordSub: '{els} elements · {open} open clash{es} after resolution · six agents, one plate',
    openClashLegend: 'open clash',
    gaName: 'General arrangement plan',
    gaTitle: 'Level 01 — fit-out',
    ceilName: 'Reflected ceiling plan',
    ceilTitle: 'Level 01 — ceiling at {mm} mm',
    structName: 'Structural framing plan',
    structTitle: 'Level 01 — steel and slab',
    mepName: 'MEP services plan',
    mepTitle: 'Level 01 — ductwork, pipe, sprinkler',
    doorName: 'Door schedule',
    doorTitle: 'Level 01 — all doors',
    doorHeading: 'Door schedule — {n} doors',
    doorNote: 'Tags cross-reference A-101. Ratings per room program.',
    doorHeads: ['TAG', 'ROOM', 'SIZE (mm)', 'SWING', 'RATING', 'LEAF'],
    boqName: 'Bill of quantities',
    boqTitle: 'Level 01 — measured',
    boqNote: 'Measured from the resolved model. Contingency 10%. Rate basis ×{mult}.',
    boqHeads: ['CODE', 'DESCRIPTION', 'QTY', 'RATE', 'TOTAL'],
    subtotal: 'Subtotal',
    contingency: 'Contingency',
    total: 'Total',
    overall: 'Overall',
    doNotScale: 'Do not scale'
  },
  de: {
    sub: 'Sechs-Agenten-Ausbaupipeline',
    revLabel: 'REV',
    sheetLabel: 'BLATT',
    scaleLabel: '1:',
    coordHeading: 'EBENE 01 — KOORDINATIONSPLAN',
    coordName: 'Koordinationsplan',
    coordSub: '{els} Elemente · {open} offene Konflikte nach der Lösung · sechs Agenten, eine Platte',
    openClashLegend: 'offener Konflikt',
    gaName: 'Grundriss Gesamtanlage',
    gaTitle: 'Ebene 01 — Ausbau',
    ceilName: 'Reflektierte Deckenplanung',
    ceilTitle: 'Ebene 01 — Decke bei {mm} mm',
    structName: 'Tragwerksplan',
    structTitle: 'Ebene 01 — Stahl und Platte',
    mepName: 'TGA-Installationsplan',
    mepTitle: 'Ebene 01 — Kanäle, Rohre, Sprinkler',
    doorName: 'Türenliste',
    doorTitle: 'Ebene 01 — alle Türen',
    doorHeading: 'Türenliste — {n} Türen',
    doorNote: 'Schlüssel verweisen auf A-101. Einstufung nach Raumnutzung.',
    doorHeads: ['SCHLÜSSEL', 'RAUM', 'GRÖSSE (mm)', 'ANTRITT', 'EINSTUFUNG', 'FLÜGEL'],
    boqName: 'Mengenliste',
    boqTitle: 'Ebene 01 — vermessen',
    boqNote: 'Aus dem gelösten Modell vermessen. contingency 10 %. Rate basis ×{mult}.',
    boqHeads: ['CODE', 'BESCHREIBUNG', 'MENGE', 'ANSATZ', 'SUMME'],
    subtotal: 'Zwischensumme',
    contingency: 'Risiko',
    total: 'Summe',
    overall: 'Gesamt',
    doNotScale: 'Nicht maßstäblich'
  }
};

export const locales = () => Object.keys(BUNDLES);

export function stringsFor(lang) {
  return BUNDLES[lang] ?? BUNDLES[DEFAULT_LOCALE];
}

// '{els} elements · {open} open clash{es}' with {els: 40, open: 2} → filled.
export function fill(template, vars) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ''));
}
