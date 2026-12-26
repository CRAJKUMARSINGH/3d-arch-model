import { detect, buildIndex, isSolid } from './clash.js';
import { GridIndex } from './index.js';
import { overlaps, CEIL_H, levelElevation } from './model.js';
import { routeAabb } from './route.js';
import { RATES } from './boq.js';

const MAX_PASSES = 6;
const MAX_MOVES = 8;
const MAX_ATTEMPTS = 2;
const MAX_REVERTS = 4;
const HEADROOM = 2400;
const CLEARANCE = 50;
const JOG = 300;

// Splice a jog into a run service's route so a reroute reads as a detour rather
// than a sideways copy of the same box. The run is nudged clear of the host by
// the same clearance the old translation used, then its middle is offset to
// leave exactly two bends (four points). Services with no route — point heads
// such as sprinklers — keep the old whole-box translation.
const reroute = (svc, offset) => {
  const route = svc.route;
  if (!route || route.length < 2 || !svc.profile) {
    return () => {
      svc.aabb.x += offset.x;
      svc.aabb.y += offset.y;
      svc.aabb.z += offset.z;
    };
  }

  const first = route[0];
  const last = route[route.length - 1];
  const shift = (p) => ({ x: p.x + offset.x, y: p.y + offset.y, z: p.z + offset.z });
  const a = shift(first);
  const b = shift(last);
  const alongX = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const p1 = alongX ? { x: a.x, y: a.y + JOG, z: a.z } : { x: a.x + JOG, y: a.y, z: a.z };
  const p2 = alongX ? { x: b.x, y: b.y + JOG, z: b.z } : { x: b.x + JOG, y: b.y, z: b.z };

  return () => {
    svc.route = [a, p1, p2, b];
    svc.aabb = routeAabb(svc.route, svc.profile);
  };
};

const LADDER = [
  {
    name: 'lower',
    apply(svc, host) {
      // Headroom is measured from the storey's own floor, so a first-floor run
      // is never sunk through the slab into the storey below.
      const floor = levelElevation(svc.level);
      const target = host.aabb.z - svc.aabb.h - CLEARANCE;
      if (target < floor + HEADROOM || target >= svc.aabb.z) return null;
      return () => { svc.aabb.z = target; };
    }
  },
  {
    name: 'reroute-x',
    apply(svc, host) {
      return reroute(svc, { x: host.aabb.w / 2 + svc.aabb.w / 2 + 100, y: 0, z: 0 });
    }
  },
  {
    name: 'reroute-y',
    apply(svc, host) {
      return reroute(svc, { x: 0, y: host.aabb.d / 2 + svc.aabb.d / 2 + 100, z: 0 });
    }
  },
  {
    name: 'shrink',
    apply(svc) {
      if (svc.type !== 'duct' || svc.aabb.h <= 150) return null;
      const next = { ...svc.aabb, h: Math.max(150, Math.round(svc.aabb.h * 0.6)) };
      if (ductVelocity(svc, next) > (RATES.duct?.maxVelocity ?? 6)) return null;
      return () => { svc.aabb.h = next.h; };
    }
  },
  {
    name: 'raise-into-void',
    apply(svc, host, voidDepth = 0) {
      if (voidDepth <= 0) return null;
      const ceiling = levelElevation(svc.level) + CEIL_H + voidDepth;
      if (svc.aabb.z + svc.aabb.h >= ceiling) return null;
      return () => { svc.aabb.z = ceiling - svc.aabb.h; };
    }
  }
];

export function ductVelocity(svc, aabb = svc.aabb) {
  const flow = svc.meta?.flow;
  if (!flow) return 0;
  const dims = [aabb.w, aabb.d, aabb.h].sort((a, b) => a - b);
  const section = (dims[0] * dims[1]) / 1e6;
  return section > 0 ? (flow / 1000) / section : Infinity;
}

const inside = (aabb, bbox) =>
  bbox &&
  aabb.x >= bbox.x &&
  aabb.y >= bbox.y &&
  aabb.x + aabb.w <= bbox.x + bbox.w &&
  aabb.y + aabb.d <= bbox.y + bbox.d;

function blocked(svc, aabb, solids, services) {
  for (const s of solids.query(aabb, isSolid, svc.discipline)) {
    if (overlaps(aabb, s.aabb, 0)) return s;
  }
  for (const o of services.query(aabb)) {
    if (o === svc) continue;
    if (overlaps(aabb, o.aabb, 0)) return o;
  }
  return null;
}

export function resolveIterative(elements, plan, { onPass = () => {}, index } = {}) {
  const solids = index ?? buildIndex(elements);
  const serviceEls = elements.filter((e) => !isSolid(e));
  const services = new GridIndex();
  for (const e of serviceEls) services.insert(e);

  const byId = new Map(elements.map((e) => [e.id, e]));
  const moves = new Map();
  const attempts = new Map();
  const actions = [];
  const ledger = [];
  const exceptions = new Map();
  const passes = [];
  const revertedPairs = new Set();

  const voids = new Map((plan.rooms || []).map((r) => [r.id, r.void ?? plan.void ?? 0]));
  const voidFor = (svc) => voids.get(svc.meta?.room) ?? plan.void ?? 0;
  const pairOf = (c) => `${c.service}|${c.host}`;
  const stateHash = () => serviceEls
    .map((e) => `${e.id}:${e.aabb.x},${e.aabb.y},${e.aabb.z},${e.aabb.w},${e.aabb.d},${e.aabb.h}`)
    .sort()
    .join('|');
  const seen = new Set([stateHash()]);

  let remaining = detect(elements, { index: solids });
  onPass({ pass: 0, remaining: remaining.length, actions: 0 });

  for (let pass = 1; pass <= MAX_PASSES && remaining.length; pass++) {
    const before = remaining.length;
    const accepted = [];

    for (const clash of remaining) {
      const svc = byId.get(clash.service);
      const host = byId.get(clash.host);
      if (!svc || !host) {
        exceptions.set(pairOf(clash), { ...clash, reason: 'missing element' });
        continue;
      }

      const pair = `${svc.id}|${clash.id}`;
      const tries = attempts.get(pair) || 0;
      if (tries >= MAX_ATTEMPTS) {
        exceptions.set(pairOf(clash), { ...clash, reason: `pair attempt cap (${MAX_ATTEMPTS})` });
        continue;
      }

      const used = moves.get(svc.id) || 0;
      if (used >= MAX_MOVES) {
        exceptions.set(pairOf(clash), { ...clash, reason: `element move budget (${MAX_MOVES})` });
        continue;
      }

      attempts.set(pair, tries + 1);

      let taken = false;
      let lastBlocker = null;

      for (const rung of LADDER) {
        const undo = rung.apply(svc, host, voidFor(svc));
        if (!undo) continue;

        const snapshot = { aabb: { ...svc.aabb }, route: svc.route ? svc.route.map((p) => ({ ...p })) : null };
        undo();

        const hit = blocked(svc, svc.aabb, solids, services);
        const ok = !hit && inside(svc.aabb, plan.bbox) && svc.aabb.z >= levelElevation(svc.level) + HEADROOM;

        if (ok) {
          moves.set(svc.id, used + 1);
          services.refresh(svc);
          exceptions.delete(pairOf(clash));
          const record = {
            pass, clash: clash.id, element: svc.id, action: rung.name,
            before: { ...snapshot.aabb }, after: { ...svc.aabb }
          };
          actions.push(record);
          ledger.push({ record, svc, host: host.id, snapshot });
          accepted.push(record);
          taken = true;
          break;
        }

        Object.assign(svc.aabb, snapshot.aabb);
        if (snapshot.route) svc.route = snapshot.route.map((p) => ({ ...p }));
        lastBlocker = hit;
      }

      if (!taken) {
        exceptions.set(pairOf(clash), {
          ...clash,
          reason: lastBlocker ? `still clashes with ${lastBlocker.id}` : 'ladder exhausted'
        });
      }
    }

    // Validate-then-commit: an accepted box may be invalidated by a later move.
    // Revert any now-invalid action newest-first, restoring the exact prior aabb.
    let reverted = 0;
    let capped = false;
    for (let i = ledger.length - 1; i >= 0; i--) {
      const { record, svc, host, snapshot } = ledger[i];
      if (!blocked(svc, svc.aabb, solids, services)) continue;
      if (reverted >= MAX_REVERTS) {
        capped = true;
        break;
      }
      Object.assign(svc.aabb, snapshot.aabb);
      if (snapshot.route) svc.route = snapshot.route.map((p) => ({ ...p }));
      services.refresh(svc);
      ledger.splice(i, 1);
      const ai = actions.indexOf(record);
      if (ai >= 0) actions.splice(ai, 1);
      revertedPairs.add(`${svc.id}|${host}`);
      reverted++;
    }

    remaining = detect(elements, { index: solids });

    const progress = remaining.length < before;
    const hash = stateHash();
    const oscillating = seen.has(hash);
    seen.add(hash);

    passes.push({ pass, before, after: remaining.length, actions: accepted.length - reverted, reverted });
    onPass({ pass, remaining: remaining.length, actions: accepted.length - reverted });

    if (capped || !progress || oscillating) {
      for (const c of remaining) {
        if (!exceptions.has(pairOf(c))) exceptions.set(pairOf(c), { ...c, reason: 'no net progress' });
      }
      break;
    }
  }

  const reverted = remaining.filter((c) => revertedPairs.has(pairOf(c))).length;

  // The reported exception set is exactly the clashes that survived: stale
  // entries from earlier passes are dropped, so `open === exceptions.length`.
  const sorted = remaining
    .map((c) => exceptions.get(pairOf(c)) ?? { ...c, reason: 'unresolved after final pass' })
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

  return { passes, actions, exceptions: sorted, remaining, reverted, solids, services };
}
