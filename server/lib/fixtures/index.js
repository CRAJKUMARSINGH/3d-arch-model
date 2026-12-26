import { mallPlan } from './mall.js';
import { clinicPlan } from './clinic.js';
import { stackPlan } from './stack.js';
import { demoPlan } from '../plan.js';

const FIXTURES = {
  demo: { label: 'Demo plate — 40 × 30 m', build: demoPlan },
  clinic: { label: 'Clinic — 60 × 30 m outpatient', build: clinicPlan },
  mall: { label: 'Mall — 120 × 40 m retail', build: mallPlan },
  stack: { label: 'Stack — two storeys over one 48 × 19 m footprint', build: stackPlan }
};

export const list = () => Object.entries(FIXTURES).map(([id, f]) => ({ id, label: f.label }));
export const get = (name) => (FIXTURES[name] ? FIXTURES[name].build() : null);
