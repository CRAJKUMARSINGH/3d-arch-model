# 01-plan-intake

The plan intake is the only place a plan is allowed to be ambiguous, and it is still the strictest file in the repo. Everything downstream trusts the room ids, the programs and the bounding box it returns.

A room without a program is a hard failure, not a default. Do not quietly file it as an office: the program decides its door rating on D-501 and its rate multiplier on Q-401.

The bounding box is derived from the room polygons, never supplied, and areas come from the shoelace formula in square millimetres. Move the box and every dimension chain, every sheet crop and the whole walkthrough path move with it, because intake errors never stay at intake.

Check yourself with npm test -- test/plan.test.js: a room with no program must throw.
