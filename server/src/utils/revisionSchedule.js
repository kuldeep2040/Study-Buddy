// The spaced-revision schedule (owner's decision, 2026-12-11): revise a topic 1, 3, 7 and 21 days
// after studying it.
//
// A missed revision is NOT skipped: it stays "N days late" until done, and the NEXT one is counted
// from the day it was actually done. So each revision is due a fixed GAP after the previous one:
//   studied Mon → rev 1 Tue (+1) → rev 2 Thu (+2) → rev 3 Mon (+4) → rev 4 two weeks later (+14)
// Done on time, that's exactly day 1, 3, 7 and 21 after studying. Done 2 days late, everything after
// moves 2 days later, keeping the spacing that makes it stick.
import { addDays } from './time.js';

/** Days after studying, when everything is done on time. */
export const REVISION_DAYS = [1, 3, 7, 21];
export const TOTAL_REVISIONS = REVISION_DAYS.length;

/** Gap in days between revision `step` (1–4) and the one before it (or the study day). */
export function gapBeforeStep(step) {
  return REVISION_DAYS[step - 1] - (step > 1 ? REVISION_DAYS[step - 2] : 0);
}

/** When revision `step` is due, given the day the previous one was done (the study day for step 1). */
export function dueDateFor(step, previousDay) {
  return addDays(previousDay, gapBeforeStep(step));
}
