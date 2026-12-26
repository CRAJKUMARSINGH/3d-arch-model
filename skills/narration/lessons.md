# Lesson scripts

Nineteen lessons, one per syllabus lesson, grouped by the repository's six skill modules (4 / 4 / 4 / 2 / 2 / 3).
Each `## slug` section is the script the lesson page prints and the audio is rendered from.

## 1-1-install-and-first-run
Clone the repository and run the three commands in the readme. You now have the same model on every machine, with no API key and no network. Press Run and watch the six agents build the plate.

## 1-2-repo-and-skill-layout
Six skills live in one directory, one per pipeline stage, and each is served verbatim at its own route. Read them in order before you change anything, because every stage hands its output to the next.

## 1-3-the-plan-intake-contract
A plan is JSON or DXF, and both land on the same contract: rooms, programs, polygons and voids. Break the contract and the importer tells you exactly why, instead of guessing at your geometry.

## 1-4-reading-a-run
A run streams stage events, then a done payload. Learn to read the exception list before you read the model, because one surviving clash with a reason is worth more than a clean-looking number.

## 2-1-plate-to-rooms
The planner cuts the plate into rooms from the brief. Every room carries a program, and the program drives everything after it, from the kit that furnishes the room to the rating on its doors.

## 2-2-grid-and-columns
Columns land on the grid, not on the walls. Move the grid and the frame follows it, so a layout change is a grid change, and the structural agents re-derive the columns from the new lines.

## 2-3-massing-extrusion
Walls extrude to ceiling height and the roof closes the mass. This is the model the rest of the pipeline defends, so massing errors surface later as clashes rather than as crashes.

## 2-4-determinism-and-seeds
The seed comes from the plate. Two runs of the same plate agree element for element, and that is the point: a run you cannot reproduce is a run you cannot defend in a review.

## 3-1-sheet-set-and-title-blocks
Ten sheets, in order, coordination plate first. The title block carries the revision, and a reissue bumps the letter and keeps the copy it superseded instead of overwriting history.

## 3-2-dimensions-and-tags
Dimensions run off the wall faces and tags off the schedule. Neither is drawn by hand, so when the geometry moves the dimensions follow it and the tags stay bound to real elements.

## 3-3-door-schedules-and-swings
A door rates off both rooms and takes the stricter side of the two. Furniture that falls under a door's swing is not emitted at all, because a swing is a clearance rule, not a review comment.

## 3-4-furniture-from-program
Furniture comes from the program underfoot: desk and chair runs for office, gondolas for retail, counter and sink for wet, rack rows for plant, and nothing at all for circulation.

## 4-1-measuring-and-pricing
Quantities come from geometry and rates from the brief, and the tie-out to the total is exact. It is still not a tender: it is a measured bill you can reconcile line by line against the model.

## 4-2-revisions-and-issue-sets
The issue set prints one page per sheet number as real, extractable text. Reissuing bumps the revision and keeps the superseded copy, so the set you sent last week is still retrievable.

## 5-1-camera-path-from-circulation
The camera walks the circulation, not a spline you drew. One corridor means one path, so a plate that offers a single circulation room still gets a walk instead of a refusal.

## 5-2-eye-height-and-dwell
Eye height comes from the program underfoot and the walk dwells at interior waypoints, pausing at each decision point. Corners ease on turn gain, so the camera slows where a person would.

## 6-1-program-to-zoning
Zoning groups rooms by program before anything is drawn. Circulation is resolved first, so the services have a spine to follow and the layout does not fight its own corridors.

## 6-2-swing-clearance-rules
A swing is a swept quadrant off the partition edge, derived from the door and the wall, not drawn by hand. Clearance is a rule the model enforces, so no furniture ever blocks a leaf.

## 6-3-redlines-to-model
A redline is a diff against the model. Re-run the pipeline against the changed brief, then compare the two runs, and the redline becomes an element list you can act on instead of a marked-up PDF.
