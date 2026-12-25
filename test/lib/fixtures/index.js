import * as crowded from './crowded.js';
import * as clinic from './clinic.js';

// Only fixtures with a declared open-clash ceiling are registered, so the
// meta-test below cannot be satisfied by an unmeasured plate.
const FIXTURES = { clinic, crowded };

export const list = () => Object.entries(FIXTURES).map(([id, f]) => ({ id, label: f.label }));
export const get = (name) => (FIXTURES[name] ? FIXTURES[name].build() : null);
