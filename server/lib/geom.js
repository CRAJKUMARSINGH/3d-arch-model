export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function shoelace(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

export const areaOf = (poly) => Math.abs(shoelace(poly));
export const isCCW = (poly) => shoelace(poly) > 0;

export function centroid(poly) {
  const a = shoelace(poly);
  if (Math.abs(a) < 1e-9) return poly[0];
  let x = 0;
  let y = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const f = p.x * q.y - q.x * p.y;
    x += (p.x + q.x) * f;
    y += (p.y + q.y) * f;
  }
  return { x: x / (6 * a), y: y / (6 * a) };
}

export function bboxOfPoints(pts) {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y };
}

export function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    const straddles = a.y > pt.y !== b.y > pt.y;
    if (straddles && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const perpDist = (p, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
};

export function simplify(pts, eps = 30) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let worst = 0;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const d = perpDist(pts[i], pts[first], pts[last]);
      if (d > worst) { worst = d; index = i; }
    }
    if (worst > eps && index !== -1) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

export function chaikin(pts, iterations = 2) {
  let out = pts;
  for (let k = 0; k < iterations; k++) {
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i];
      const b = out[(i + 1) % out.length];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    out = next;
  }
  return out;
}

const STEP = Math.PI / 24;

export function sampleArc(center, radius, a1, a2, maxStep = STEP) {
  let sweep = a2 - a1;
  while (sweep <= -Math.PI * 2) sweep += Math.PI * 2;
  while (sweep > Math.PI * 2) sweep -= Math.PI * 2;
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / maxStep));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const a = a1 + (sweep * i) / steps;
    out.push({ x: center.x + Math.cos(a) * radius, y: center.y + Math.sin(a) * radius });
  }
  return out;
}

export function sampleCircle(center, radius) {
  return sampleArc(center, radius, 0, Math.PI * 2);
}

export function sampleEllipse(center, major, ratio, t1 = 0, t2 = Math.PI * 2) {
  const rot = Math.atan2(major.y, major.x);
  const rMaj = Math.hypot(major.x, major.y);
  const rMin = rMaj * (ratio || 1);
  const steps = Math.max(8, Math.ceil(Math.abs(t2 - t1) / STEP));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = t1 + ((t2 - t1) * i) / steps;
    const x = Math.cos(t) * rMaj;
    const y = Math.sin(t) * rMin;
    out.push({ x: center.x + x * Math.cos(rot) - y * Math.sin(rot), y: center.y + x * Math.sin(rot) + y * Math.cos(rot) });
  }
  return out;
}

export function bulgeToPoints(p1, p2, bulge) {
  const chord = dist(p1, p2);
  if (Math.abs(bulge) < 1e-6 || chord < 1e-6) return [p1, p2];
  const theta = 4 * Math.atan(bulge);
  const radius = Math.abs(chord / (2 * Math.sin(theta / 2)));
  const m = mid(p1, p2);
  const u = { x: (p2.x - p1.x) / chord, y: (p2.y - p1.y) / chord };
  const n = { x: -u.y, y: u.x };
  const offset = radius * Math.cos(theta / 2);
  const center = { x: m.x + n.x * offset, y: m.y + n.y * offset };
  const a1 = Math.atan2(p1.y - center.y, p1.x - center.x);
  return sampleArc(center, radius, a1, a1 + theta);
}

export function catmullRom(pts, samplesPerSpan = 8) {
  if (pts.length < 2) return pts.slice();
  const padded = [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < padded.length - 2; i++) {
    const p0 = padded[i - 1];
    const p1 = padded[i];
    const p2 = padded[i + 1];
    const p3 = padded[i + 2];
    for (let s = 0; s < samplesPerSpan; s++) {
      const t = s / samplesPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// --- B-spline sampling, approximated to a chord tolerance ---------------------
// A DXF SPLINE gives control points, a degree and (optionally) a knot vector.
// Evaluate the curve with De Boor's algorithm over a dense parameter sweep, then
// drop vertices with Ramer–Douglas–Peucker so the polyline stays within `tol` of
// the curve. `tol <= 0` keeps the dense sweep, which is what a test compares to.
function clampedKnots(count, degree) {
  const m = count + degree + 1;
  const U = new Array(m);
  for (let i = 0; i < m; i++) {
    if (i <= degree) U[i] = 0;
    else if (i >= count) U[i] = 1;
    else U[i] = (i - degree) / (count - degree);
  }
  return U;
}

function deBoor(degree, x, U, P) {
  const last = P.length - 1;
  let k = degree;
  while (k < last && x >= U[k + 1]) k++;
  const d = [];
  for (let j = 0; j <= degree; j++) d[j] = { x: P[j + k - degree].x, y: P[j + k - degree].y };
  for (let r = 1; r <= degree; r++) {
    for (let j = degree; j >= r; j--) {
      const i = j + k - degree;
      const denom = U[i + degree - r + 1] - U[i];
      const a = denom === 0 ? 0 : (x - U[i]) / denom;
      d[j] = { x: d[j - 1].x * (1 - a) + d[j].x * a, y: d[j - 1].y * (1 - a) + d[j].y * a };
    }
  }
  return d[degree];
}

export function sampleBSpline(ctrl, { degree = 3, knots, tol = 5, closed = false } = {}) {
  const count = ctrl.length;
  if (count < 3) return ctrl.map((p) => ({ x: p.x, y: p.y }));
  const p = Math.max(1, Math.min(degree, count - 1));
  const U = knots && knots.length === count + p + 1 ? knots.map(Number) : clampedKnots(count, p);
  const lo = U[p];
  const hi = U[count];
  const steps = Math.max(48, count * 24);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(deBoor(p, lo + ((hi - lo) * i) / steps, U, ctrl));
  }
  if (closed) pts.push({ x: pts[0].x, y: pts[0].y });
  return tol > 0 ? simplify(pts, tol) : pts;
}

export const segKey = (a, b) =>
  [a, b].map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).sort().join('|');

export function chainSegments(segments, tol = 60) {
  const open = segments.map((s) => [s[0], s[1]]);
  const rings = [];
  while (open.length) {
    const chain = open.shift();
    let grew = true;
    while (grew) {
      grew = false;
      const head = chain[0];
      const tail = chain[chain.length - 1];
      for (let i = 0; i < open.length; i++) {
        const [a, b] = open[i];
        if (dist(tail, a) <= tol) { chain.push(b); open.splice(i, 1); grew = true; break; }
        if (dist(tail, b) <= tol) { chain.push(a); open.splice(i, 1); grew = true; break; }
        if (dist(head, a) <= tol) { chain.unshift(b); open.splice(i, 1); grew = true; break; }
        if (dist(head, b) <= tol) { chain.unshift(a); open.splice(i, 1); grew = true; break; }
      }
    }
    if (chain.length >= 4 && dist(chain[0], chain[chain.length - 1]) <= tol) rings.push(chain);
  }
  return rings;
}

export function orient(poly, ccw = true) {
  return (shoelace(poly) > 0) === ccw ? poly.slice() : poly.slice().reverse();
}

function lineIntersect(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
}

export function inset(poly, d, { preserve = false } = {}) {
  const ring = preserve ? poly.slice() : orient(poly, true);
  const n = ring.length;
  const lines = ring.map((a, i) => {
    const b = ring[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * d;
    const ny = (dx / len) * d;
    return [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }];
  });
  return ring.map((_, i) => {
    const prev = lines[(i - 1 + n) % n];
    const cur = lines[i];
    return lineIntersect(prev[0], prev[1], cur[0], cur[1]) || cur[0];
  });
}

export function insetSafe(poly, d) {
  const before = areaOf(poly);
  const after = inset(poly, d);
  const area = areaOf(after);
  return area > 0 && area < before ? after : poly.slice();
}

export const areaWithHoles = (poly, holes = []) =>
  areaOf(poly) - holes.reduce((s, h) => s + areaOf(h), 0);
