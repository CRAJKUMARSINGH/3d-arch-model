import * as G from './geom.js';

const EYE = 1650;
const LOOK_AHEAD = 2500;
const TILT = 80;
const SPEED = 1200;
const MIN_S = 20;
const MAX_S = 120;

export function buildPath(plan) {
  let waypoints = (plan.rooms || [])
    .filter((r) => ['circulation', 'atrium'].includes(r.program) && r.poly?.length)
    .map((r) => G.centroid(r.poly));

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
      { x: lo + Math.min(1500, (hi - lo) / 4), y: yMid },
      { x: hi - Math.min(1500, (hi - lo) / 4), y: yMid }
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

  const dense = G.catmullRom(G.chaikin(ordered, 2), 10);
  const total = dense.reduce((s, p, i) => (i ? s + G.dist(dense[i - 1], p) : 0), 0);

  const points = dense.map((p) => ({ x: p.x, y: p.y, z: EYE }));
  const targets = dense.map((p, i) => {
    const ahead = dense[Math.min(dense.length - 1, i + Math.max(1, Math.round(LOOK_AHEAD / 60)))];
    return { x: ahead.x, y: ahead.y, z: EYE - TILT };
  });

  const duration = Math.min(MAX_S, Math.max(MIN_S, total / SPEED));

  return {
    points,
    targets,
    duration,
    lengthMm: Math.round(total),
    fov: 62,
    near: 100,
    far: 100000,
    keyframes: points.map((p, i) => ({
      t: +(duration * (i / Math.max(1, points.length - 1))).toFixed(2),
      at: p,
      look: targets[i]
    })),
    manifest: {
      waypoints: ordered.length,
      curvePoints: points.length,
      lengthM: +(total / 1000).toFixed(1),
      durationS: +duration.toFixed(1),
      speedMs: SPEED / 1000,
      eyeMm: EYE
    }
  };
}
