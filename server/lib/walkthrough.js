import * as G from './geom.js';

const EYE = 1650;
const EYE_BY_PROGRAM = { circulation: 1650, atrium: 1780 };
const DWELL_S = 0.9;
const CORNER = 1.4;
const LOOK_AHEAD = 2500;
const TILT = 80;
const SPEED = 1200;
const MIN_S = 20;
const MAX_S = 120;

const eyeFor = (program) => EYE_BY_PROGRAM[program] ?? EYE;

export function buildPath(plan) {
  let waypoints = (plan.rooms || [])
    .filter((r) => ['circulation', 'atrium'].includes(r.program) && r.poly?.length)
    .map((r) => ({ ...G.centroid(r.poly), program: r.program }));

  // A plate with one corridor still gets a walk: use the corridor's own west
  // and east edge midpoints as the two waypoints, so the camera traverses it
  // instead of refusing the plan.
  if (waypoints.length === 1) {
    const room = (plan.rooms || []).find((r) => ['circulation', 'atrium'].includes(r.program) && r.poly?.length);
    const xs = room.poly.map((p) => p.x);
    const ys = room.poly.map((p) => p.y);
    const yMid = (Math.min(...ys) + Math.max(...ys)) / 2;
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    waypoints = [
      { x: lo + Math.min(1500, (hi - lo) / 4), y: yMid, program: room.program },
      { x: hi - Math.min(1500, (hi - lo) / 4), y: yMid, program: room.program }
    ];
  }

  if (waypoints.length < 2) throw new Error('Need at least two circulation or atrium rooms.');

  const ordered = [waypoints.reduce((a, b) => (a.x <= b.x ? a : b))];
  const pool = waypoints.filter((p) => p !== ordered[0]);

  while (pool.length) {
    const last = ordered[ordered.length - 1];
    let best = 0;
    let bestD = Infinity;
    pool.forEach((p, i) => {
      const d = G.dist(last, p);
      if (d < bestD) { bestD = d; best = i; }
    });
    ordered.push(pool.splice(best, 1)[0]);
  }

  const dense = G.catmullRom(G.chaikin(ordered.map(({ x, y }) => ({ x, y })), 2), 10);

  const programAt = (p) => {
    let best = ordered[0];
    let bestD = Infinity;
    for (const w of ordered) {
      const d = G.dist(p, w);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best.program;
  };

  const points = dense.map((p) => ({ x: p.x, y: p.y, z: eyeFor(programAt(p)) }));
  const targets = dense.map((p, i) => {
    const ahead = dense[Math.min(dense.length - 1, i + Math.max(1, Math.round(LOOK_AHEAD / 60)))];
    return { x: ahead.x, y: ahead.y, z: eyeFor(programAt(ahead)) - TILT };
  });

  // Timing: walk speed on straights, ease down through corners, and dwell at
  // each interior waypoint like a person pausing at a decision point.
  const segs = points.slice(1).map((p, i) => G.dist(points[i], p));
  const turns = points.map((p, i) => {
    if (i === 0 || i === points.length - 1) return 0;
    const a = { x: p.x - points[i - 1].x, y: p.y - points[i - 1].y };
    const b = { x: points[i + 1].x - p.x, y: points[i + 1].y - p.y };
    const la = Math.hypot(a.x, a.y);
    const lb = Math.hypot(b.x, b.y);
    if (!la || !lb) return 0;
    return Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / (la * lb))));
  });

  const dwellAt = new Array(points.length).fill(0);
  for (const w of ordered.slice(1, -1)) {
    let best = 0;
    let bestD = Infinity;
    points.forEach((p, i) => {
      const d = G.dist(p, w);
      if (d < bestD) { bestD = d; best = i; }
    });
    dwellAt[best] += DWELL_S;
  }

  const weights = segs.map((len, i) => (len / SPEED) * (1 + (CORNER * (turns[i] + turns[i + 1])) / (2 * Math.PI)));
  const times = [0];
  for (let i = 0; i < weights.length; i++) times.push(times[i] + weights[i] + dwellAt[i]);

  const raw = times[times.length - 1];
  const duration = Math.min(MAX_S, Math.max(MIN_S, raw));
  const scale = raw > 0 ? duration / raw : 1;

  const keyframes = points.map((p, i) => ({
    t: +(times[i] * scale).toFixed(2),
    at: p,
    look: targets[i]
  }));

  return {
    points,
    targets,
    duration,
    lengthMm: Math.round(segs.reduce((s, l) => s + l, 0)),
    fov: 62,
    near: 100,
    far: 100000,
    keyframes,
    manifest: {
      waypoints: ordered.length,
      curvePoints: points.length,
      lengthM: +(segs.reduce((s, l) => s + l, 0) / 1000).toFixed(1),
      durationS: +duration.toFixed(1),
      speedMs: SPEED / 1000,
      eyeMm: EYE,
      dwells: ordered.length > 2 ? ordered.length - 2 : 0
    }
  };
}
