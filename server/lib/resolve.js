import { detect, buildIndex, isSolid } from './clash.js';
import { GridIndex } from './index.js';
import { overlaps, CEIL_H } from './model.js';

const MAX_PASSES = 6;
const MAX_MOVES = 8;
const MAX_ATTEMPTS = 2;
const HEADROOM = 2400;
const CLEARANCE = 50;

const LADDER = [
  {
    name: 'lower',
    apply(svc, host) {
      const target = host.aabb.z - svc.aabb.h - CLEARANCE;
      if (target < HEADROOM || target >= svc.aabb.z) return null;
      return () => { svc.aabb.z = target; };
    }
  },
  {
    name: 'reroute-x',
    apply(svc, host) {
      const shift = host.aabb.w / 2 + svc.aabb.w / 2 + 100;
      return () => { svc.aabb.x += shift; };
    }
  },
  {
    name: 'reroute-y',
    apply(svc, host) {
      const shift = host.aabb.d / 2 + svc.aabb.d / 2 + 100;
      return () => { svc.aabb.y += shift; };
    }
  },
  {
    name: 'shrink',
    apply(svc) {
      if (svc.type !== 'duct' || svc.aabb.h <= 150) return null;
      return () => { svc.aabb.h = Math.max(150, Math.round(svc.aabb.h * 0.6)); };
    }
  },
  {
    name: 'raise-into-void',
    apply(svc, host, voidDepth = 0) {
      if (voidDepth <= 0) return null;
      const ceiling = CEIL_H + voidDepth;
      if (svc.aabb.z + svc.aabb.h >= ceiling) return null;
      return () => { svc.aabb.z = ceiling - svc.aabb.h; };
    }
  }
];

const inside = (aabb, bbox) =>
  bbox &&
  aabb.x >= bbox.x &&
  aabb.y >= bbox.y &&
  aabb.x + aabb.w <= bbox.x + bbox.w &&
  aabb.y + aabb.d <= bbox.y + bbox.d;

function blocked(svc, aabb, solids, services) {
  for (const s of solids.query(aabb, isSolid)) {
    if (overlaps(aabb, s.aabb, 0)) return s;
  }
  for (const o of services.query(aabb)) {
    if (o === svc) continue;
    if (overlaps(aabb, o.aabb, 0)) return o;
  }
  return null;
}

export function resolveIterative(elements, plan, { onPass = () => {} } = {}) {
  const solids = buildIndex(elements);
  const services = new GridIndex();
  for (const e of elements) if (!isSolid(e)) services.insert(e);

  const byId = new Map(elements.map((e) => [e.id, e]));
  const moves = new Map();
  const attempts = new Map();
  const actions = [];
  const exceptions = new Map();
  const passes = [];

  const voids = new Map((plan.rooms || []).map((r) => [r.id, r.void ?? plan.void ?? 0]));
  const voidFor = (svc) => voids.get(svc.meta?.room) ?? plan.void ?? 0;

  let remaining = detect(elements, { index: solids });
  onPass({ pass: 0, remaining: remaining.length, actions: 0 });

  for (let pass = 1; pass <= MAX_PASSES && remaining.length; pass++) {
    const before = remaining.length;
    const accepted = [];

    for (const clash of remaining) {
      const svc = byId.get(clash.service);
      const host = byId.get(clash.host);
      if (!svc || !host) {
        exceptions.set(clash.id, { ...clash, reason: 'missing element' });
        continue;
      }

      const pair = `${svc.id}|${clash.id}`;
      const tries = attempts.get(pair) || 0;
      if (tries >= MAX_ATTEMPTS) {
        exceptions.set(clash.id, { ...clash, reason: `pair attempt cap (${MAX_ATTEMPTS})` });
        continue;
      }

      const used = moves.get(svc.id) || 0;
      if (used >= MAX_MOVES) {
        exceptions.set(clash.id, { ...clash, reason: `element move budget (${MAX_MOVES})` });
        continue;
      }

      attempts.set(pair, tries + 1);

      let taken = false;
      let lastBlocker = null;

      for (const rung of LADDER) {
        const undo = rung.apply(svc, host, voidFor(svc));
        if (!undo) continue;

        const snapshot = { ...svc.aabb };
        undo();

        const hit = blocked(svc, svc.aabb, solids, services);
        const ok = !hit && inside(svc.aabb, plan.bbox) && svc.aabb.z >= HEADROOM;

        if (ok) {
          moves.set(svc.id, used + 1);
          services.refresh(svc);
          exceptions.delete(clash.id);
          accepted.push({ pass, clash: clash.id, element: svc.id, action: rung.name });
          taken = true;
          break;
        }

        Object.assign(svc.aabb, snapshot);
        lastBlocker = hit;
      }

      if (!taken) {
        exceptions.set(clash.id, {
          ...clash,
          reason: lastBlocker ? `still clashes with ${lastBlocker.id}` : 'ladder exhausted'
        });
      }
    }

    remaining = detect(elements, { index: solids });
    actions.push(...accepted);
    passes.push({ pass, before, after: remaining.length, actions: accepted.length });
    onPass({ pass, remaining: remaining.length, actions: accepted.length });

    if (remaining.length >= before) {
      for (const c of remaining) {
        if (!exceptions.has(c.id)) exceptions.set(c.id, { ...c, reason: 'no net progress' });
      }
      break;
    }
  }

  const sorted = [...exceptions.values()]
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

  return { passes, actions, exceptions: sorted, remaining, solids, services };
}
