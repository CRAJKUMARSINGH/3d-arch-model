// Open-clash budgets. Every fixture declares one; a new fixture without an
// entry fails the meta-test below.
//
// When a change lowers an open count, lower the ceiling in the same commit.
// A ceiling that is never lowered stops being a signal.
export const CEILINGS = {
  clinic: { open: 8, raiseShare: 0.15 },
  crowded: { open: 16, raiseShare: 0 }
};
