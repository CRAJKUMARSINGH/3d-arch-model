import * as G from './geom.js';
import { levelElevation } from './model.js';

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

/** The program of the room containing a point, or null in the open. */
export function programAt(plan, point) {
  for (const room of plan.rooms ?? []) {
    const b = room.bbox;
    if (!b) continue;
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.d) {
      return room.program ?? null;
    }
  }
  return null;
}

export function buildPath(plan) {
  let waypoints = (plan.rooms || [])
    .filter((r) => ['circulation', 'atrium'].includes(r.program) && r.poly?.length)
    .map((r) => ({ ...G.centroid(r.poly), program: r.program, level: r.level ?? 0 }));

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
    const level = room.level ?? 0;
    waypoints = [
      { x: lo + Math.min(1500, (hi - lo) / 4), y: yMid, program: room.program, level },
      { x: hi - Math.min(1500, (hi - lo) / 4), y: yMid, program: room.program, level }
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

  // The eye follows the nearest waypoint's program and storey: a step up to a
  // first-floor corridor lifts the camera by a full storey height.
  const waypointAt = (p) => {
    let best = ordered[0];
    let bestD = Infinity;
    for (const w of ordered) {
      const d = G.dist(p, w);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  };
  const eyeAt = (p) => {
    const w = waypointAt(p);
    return levelElevation(w.level) + eyeFor(w.program);
  };

  const points = dense.map((p) => ({ x: p.x, y: p.y, z: eyeAt(p) }));
  const targets = dense.map((p, i) => {
    const ahead = dense[Math.min(dense.length - 1, i + Math.max(1, Math.round(LOOK_AHEAD / 60)))];
    return { x: ahead.x, y: ahead.y, z: eyeAt(ahead) - TILT };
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

  // The walk's own waypoints, each stamped with the time the camera reaches it,
  // the program underfoot and the eye height that program implies — so a caption
  // and the eye can never disagree about which room the camera is in.
  const durationS = +duration.toFixed(1);
  const walkWaypoints = ordered.map((w) => ({ x: w.x, y: w.y, program: w.program, level: w.level ?? 0 }));
  // Dwell times follow the tour, so the search only looks forward from the last
  // waypoint's point. A plain nearest-point scan can latch onto the far end of
  // the curve and send a caption backwards.
  const dwells = [];
  let from = 0;
  for (const w of ordered) {
    let best = from;
    let bestD = Infinity;
    for (let i = from; i < points.length; i++) {
      const d = G.dist(points[i], w);
      if (d < bestD) { bestD = d; best = i; }
    }
    from = best;
    const level = w.level ?? 0;
    dwells.push({
      at: Math.min(Number((times[best] * scale).toFixed(2)), durationS),
      program: w.program,
      level,
      eyeMm: eyeFor(w.program),
      z: levelElevation(level) + eyeFor(w.program)
    });
  }

  return {
    points,
    targets,
    duration,
    durationS,
    waypoints: walkWaypoints,
    dwells,
    lengthMm: Math.round(segs.reduce((s, l) => s + l, 0)),
    fov: 62,
    near: 100,
    far: 100000,
    keyframes,
    manifest: {
      waypoints: ordered.length,
      curvePoints: points.length,
      lengthM: +(segs.reduce((s, l) => s + l, 0) / 1000).toFixed(1),
      durationS,
      speedMs: SPEED / 1000,
      eyeMm: EYE,
      dwells: ordered.length > 2 ? ordered.length - 2 : 0,
      levels: [...new Set(ordered.map((w) => w.level ?? 0))].sort((a, b) => a - b)
    }
  };
}
