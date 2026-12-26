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
    coordHeading: 'LEVEL {lv} — COORDINATION PLAN',
    coordName: 'Coordination plan',
    coordSub: '{els} elements · {open} open clash{es} after resolution · six agents, one plate',
    openClashLegend: 'open clash',
    gaName: 'General arrangement plan',
    gaTitle: 'Level {lv} — fit-out',
    ceilName: 'Reflected ceiling plan',
    ceilTitle: 'Level {lv} — ceiling at {mm} mm',
    structName: 'Structural framing plan',
    structTitle: 'Level {lv} — steel and slab',
    mepName: 'MEP services plan',
    mepTitle: 'Level {lv} — ductwork, pipe, sprinkler',
    doorName: 'Door schedule',
    doorTitle: 'Level {lv} — all doors',
    doorHeading: 'Door schedule — {n} doors',
    doorNote: 'Tags cross-reference A-101. Ratings per room program.',
    doorHeads: ['TAG', 'ROOM', 'SIZE (mm)', 'SWING', 'RATING', 'LEAF'],
    winName: 'Window & glazing schedule',
    winTitle: 'Level {lv} — glazed openings',
    winHeading: 'Window & glazing schedule — {n} openings',
    winNote: 'Every glazed opening on the plate. Sized from the model, sill height in mm.',
    winHeads: ['REF', 'SYSTEM', 'SIZE (mm)', 'SILL (mm)'],
    finName: 'Finishes & materials schedule',
    finTitle: 'Level {lv} — finishes',
    finHeading: 'Finishes & materials — {n} rooms',
    finNote: 'One line per room finish. System and area measured from the model.',
    finHeads: ['ROOM', 'PROGRAM', 'SYSTEM', 'AREA (m2)'],
    equipName: 'Equipment schedule',
    equipTitle: 'Level {lv} — equipment',
    equipHeading: 'Equipment schedule — {n} items',
    equipNote: 'Every kit item the interiors pass places, by kind.',
    equipHeads: ['REF', 'KIND', 'ROOM', 'SIZE (mm)'],
    keyPlan: 'KEY PLAN',
    revCloud: 'REVISION',
    boqName: 'Bill of quantities',
    boqTitle: 'Level {lv} — measured',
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
    coordHeading: 'EBENE {lv} — KOORDINATIONSPLAN',
    coordName: 'Koordinationsplan',
    coordSub: '{els} Elemente · {open} offene Konflikte nach der Lösung · sechs Agenten, eine Platte',
    openClashLegend: 'offener Konflikt',
    gaName: 'Grundriss Gesamtanlage',
    gaTitle: 'Ebene {lv} — Ausbau',
    ceilName: 'Reflektierte Deckenplanung',
    ceilTitle: 'Ebene {lv} — Decke bei {mm} mm',
    structName: 'Tragwerksplan',
    structTitle: 'Ebene {lv} — Stahl und Platte',
    mepName: 'TGA-Installationsplan',
    mepTitle: 'Ebene {lv} — Kanäle, Rohre, Sprinkler',
    doorName: 'Türenliste',
    doorTitle: 'Ebene {lv} — alle Türen',
    doorHeading: 'Türenliste — {n} Türen',
    doorNote: 'Schlüssel verweisen auf A-101. Einstufung nach Raumnutzung.',
    doorHeads: ['SCHLÜSSEL', 'RAUM', 'GRÖSSE (mm)', 'ANTRITT', 'EINSTUFUNG', 'FLÜGEL'],
    winName: 'Fenster- und Verglasungsliste',
    winTitle: 'Ebene {lv} — verglaste Öffnungen',
    winHeading: 'Fenster- und Verglasungsliste — {n} Öffnungen',
    winNote: 'Jede verglaste Öffnung der Platte. Aus dem Modell bemaßt, Brüstung in mm.',
    winHeads: ['REF', 'SYSTEM', 'GRÖSSE (mm)', 'BRÜSTUNG (mm)'],
    finName: 'Oberflächen- und Materialliste',
    finTitle: 'Ebene {lv} — Oberflächen',
    finHeading: 'Oberflächen und Materialien — {n} Räume',
    finNote: 'Eine Zeile je Raumoberfläche. System und Fläche aus dem Modell.',
    finHeads: ['RAUM', 'NUTZUNG', 'SYSTEM', 'FLÄCHE (m2)'],
    equipName: 'Ausstattungsliste',
    equipTitle: 'Ebene {lv} — Ausstattung',
    equipHeading: 'Ausstattungsliste — {n} Elemente',
    equipNote: 'Jedes vom Ausbau gesetzte Element, nach Art.',
    equipHeads: ['REF', 'ART', 'RAUM', 'GRÖSSE (mm)'],
    keyPlan: 'ÜBERSICHTSPLAN',
    revCloud: 'REVISION',
    boqName: 'Mengenliste',
    boqTitle: 'Ebene {lv} — vermessen',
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
