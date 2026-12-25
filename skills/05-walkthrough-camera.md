# Skill: walkthrough camera

**Use when** a coordinated model needs a review fly-through that reads like a
person walking, not a turntable.

## Inputs
- `model.elements` and the circulation/atrium rooms from `plan.rooms`
- A single entry point, always the west-most circulation centroid

## Procedure
1. Waypoints = centroids of `circulation` and `atrium` rooms only. Retail
   centroids pull the camera through shopfronts.
2. Order by nearest neighbour from the entry. Never order by room id — the id
   order is arbitrary and produces a path that doubles back.
3. Chaikin twice, then Catmull–Rom for the curve. Two Chaikin passes is the
   point where corners soften without the path cutting the corner of a wall.
4. Eye height 1650, look-ahead 2500, target 80mm below the path so the tilt
   sits on the shopfronts and not the ceiling grid.
5. Speed 1.2 m/s, clamped 20–120s, cubic ease in and out.
6. FOV 62, near 100, far 100000.

## Failure modes
- Look-ahead shorter than the corner radius: the camera whips.
- Waypoint at a room centroid that sits inside a column: the camera clips it.
- No ease out: the fly-through ends mid-stride and looks cut off.
- Recording at 30fps while the path is 20s: fine. At 60fps on a laptop GPU it
  will drop frames and the WebM will stutter.
