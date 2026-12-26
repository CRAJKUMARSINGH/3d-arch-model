// Services as polylines. A run service (duct, pipe, conduit) carries an
// explicit centreline `route` — an array of {x,y,z} points in millimetres —
// plus the rectangular cross-section `profile` swept along it. The element's
// `aabb` is the bounding box of that route expanded by half the profile, so
// clash detection and the compare baseline are unchanged while takeoff and the
// drawings can measure and draw the run as a polyline.

export function routeAabb(route, profile) {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const p of route) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }

  const w = profile?.w ?? 0;
  const d = profile?.d ?? 0;
  const h = profile?.h ?? 0;

  return {
    x: minX - w / 2,
    y: minY - d / 2,
    z: minZ - h / 2,
    w: (maxX - minX) + w,
    d: (maxY - minY) + d,
    h: (maxZ - minZ) + h
  };
}

export function routeLength(route) {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  return total;
}

// Interior vertices are the bends between straight legs. A straight two-point
// route has none; a spliced jog (four points) has two.
export function bendCount(route) {
  return Math.max(0, (route?.length ?? 0) - 2);
}
