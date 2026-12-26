# 03-documentation-sheets

Documentation is ten sheets, and each one is a pure function of the model, so a sheet can never disagree with the geometry it draws. C-001 is the coordination plate, A-101 the general arrangement with dimensions and room and door tags, A-102 the reflected ceiling, S-201 framing, M-301 services, D-501 the door schedule, W-701 windows, F-601 finishes, E-801 equipment, and Q-401 the bill.

Dimensions are the part people get wrong. Chains are drawn in sheet space but measured in model space: each station is projected, ticked, and the model gap printed in millimetres. A segment under 700 millimetres is skipped so the text does not collide, and the overall chain still has to close.

Text is never scaled with the drawing. The note says do not scale, and it means it.

Door tags are numbered once, in model order, on the plan, and the schedule reads the same tag in the same pass. Tag in the schedule instead and you get two numbering runs that drift apart.

Run npm test -- test/dims.test.js, then open A-101 and D-501 and confirm the tag counts match.
