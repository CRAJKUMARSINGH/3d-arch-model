# 05-walkthrough-camera

The walkthrough should read like a person walking, not a turntable.

Waypoints are the centroids of circulation and atrium rooms only. Retail centroids pull the camera through shopfronts, which looks wrong in a review. Order them by nearest neighbour from the entry, the west-most circulation centroid. Ordering by room id is arbitrary and makes the path double back on itself.

The curve is two Chaikin passes and then Catmull-Rom. Two passes is the point where corners soften without the path cutting the corner of a wall.

Eye height 1650, look-ahead 2500, target 80 millimetres below the path so the tilt sits on the shopfronts and not the ceiling grid. Speed is 1.2 metres a second, clamped between 20 and 120 seconds, with cubic ease in and out so the fly-through does not end mid-stride.

Run the viewer and press play.
