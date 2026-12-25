import { compareAll } from './compare.js';
import { append } from './history.js';

const rows = await compareAll();
append(rows.map((r) => ({ ...r, seeded: true })));
console.log(`seeded ${rows.length} plates`);
