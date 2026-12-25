# Void audit — clinic

## Finding

`clinic` declares a 300 mm plan-wide void. A plan default is a claim about the
whole plate; a per-room void is a claim about one room. The default is currently
optimistic, so a room nobody thought about silently gets service space it may
not have, and `raise-into-void` resolves clashes that should be exceptions.

Invert it: default the plate to zero, state 300 on the rooms that actually carry
a service zone. A room missing from the map then fails loudly instead of quietly
passing.

## Per program

| Program | Void | Basis |
| --- | --- | --- |
| exam | 300 | Ceiling grid with services above. Standard. |
| treatment | 300 | Same, plus medical gas in the void. |
| admin | 300 | Ordinary office ceiling. |
| wet | 300 | Sanitary and extract above. |
| storage | 300 | Ceiling grid, no bulkhead. |
| circulation | 300 | Corridor services run above. |
| waiting | 0 | Bulkhead to 2400 over seating. Tight. |
| entrance | 0 | Bulkhead and door closer zone. Tight. |
| imaging | 0 | Lead-lined enclosure, soffit tight, no penetrations. |
| plant | 0 | Tight to soffit by definition. |

## Verdict

Two programs are hard zeroes for physical reasons, not preference: `imaging` and
`plant`. Two more are zeroes because of a bulkhead that the massing does not
model. Everything else keeps 300.

`raise-into-void` should therefore be rare on this fixture. If the post-audit
run shows it firing more than a handful of times, the map is wrong, not the
resolver.

## Applied as

```js
const VOID = {
  exam: 300, treatment: 300, admin: 300, wet: 300, storage: 300, circulation: 300,
  waiting: 0, entrance: 0, imaging: 0, plant: 0
};

rooms.forEach((r) => { r.void = VOID[r.program] ?? 0; });
```

Anything not in the map gets zero, including a program added later.
