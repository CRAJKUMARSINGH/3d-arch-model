// Captions are derived from the walk, never listed beside it. A line is chosen by the
// program underfoot and by what the camera is doing; an override file can replace any
// program's line, and `*` replaces the generic one. There is no index coupling.

const HEADING_CHANGE = 35; // degrees

const GENERIC = {
  entry: 'You are at the entry, looking down the corridor.',
  turn: 'The route turns here, and the duct bends with it.',
  run: 'The corridor runs on. Services overhead, frame below.',
  exit: 'The walk ends here.'
};

const PROGRAM = {
  atrium: 'Open void above; the eye lifts with it.',
  circulation: 'Circulation. This is the spine the services follow.',
  office: 'Office frontage on both sides, doors already swung.',
  retail: 'Shopfront glazing, and the duct drops to the shop line.',
  plant: 'Plant. The loudest services in the building live here.',
  wet: 'Wet services branch off the stack at this wall.'
};

const bearing = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

export function parseOverrides(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('#')) continue;
    const at = line.indexOf('|');
    if (at < 1) continue;
    const key = line.slice(0, at).trim();
    const body = line.slice(at + 1).trim();
    if (key && body) out.set(key, body);
  }
  return out;
}

/**
 * One caption per waypoint. `walk.dwells` carries `at` and a program (or room id);
 * `walk.waypoints` carries the points, when the walk exposes them.
 */
export function captionsFor(walk, overrides = new Map()) {
  const dwells = walk.dwells ?? [];
  const points = walk.waypoints ?? [];
  const last = dwells.length - 1;

  return dwells.map((dwell, i) => {
    const program = dwell.program ?? dwell.room ?? 'circulation';
    const here = points[i];
    const next = points[i + 1];
    const prev = points[i - 1];
    const turning =
      here && next && prev &&
      Math.abs(bearing(prev, here) - bearing(here, next)) > HEADING_CHANGE;

    let text;
    if (i === 0) text = overrides.get('entry') ?? GENERIC.entry;
    else if (i === last) text = overrides.get('exit') ?? GENERIC.exit;
    else {
      const kind = turning ? 'turn' : 'run';
      // A turn is called a turn: the turn line outranks the program line, so a
      // camera that changes heading is named by what it does, not by where it is.
      text =
        overrides.get(program) ??
        overrides.get('*') ??
        (turning ? undefined : PROGRAM[program]) ??
        overrides.get(kind) ??
        GENERIC[kind];
    }

    return { at: Number(Number(dwell.at).toFixed(2)), text, program };
  });
}
