/** How far outside a leaf's box a straight line still counts as crossing it, and how wide a line's slot beside it is, in px. */
export const CLEAR_MARGIN_PX = 12;

/** The least gap between two boxes of one row the pass keeps, in px. */
export const CLEAR_ROW_GAP_PX = 20;

/** The share of its distance back to ELK's x every leaf moves after each sweep. */
export const CLEAR_PULL_BACK = 0.02;

/** The most projection sweeps one pass runs. */
export const CLEAR_SWEEPS_MAX = 2000;

/**
 * How many sweeps run between two crossing counts of the keep-best selection. A count reads the swept state before that
 * sweep's pull-back: after it every pulled slot sits inside the margin again, so no state would ever beat the input.
 */
export const CLEAR_CHECK_EVERY = 25;

/** A kept state is at most max(this × the input's width, the input's width + `CLEAR_WIDTH_FLOOR_PX`) wide. */
export const CLEAR_WIDTH_FACTOR = 2;

/** The width cap's floor over the input's width, in px, so a tiny graph can spread. */
export const CLEAR_WIDTH_FLOOR_PX = 400;

/** Above this many leaves × edges the pass returns its input, so a huge package graph keeps its open time. */
export const CLEAR_PAIR_CAP = 200_000;

/**
 * Above this many constraints the pass returns its input, and the build stops there. One sweep costs about 3 terms per
 * constraint, 2,000 sweeps run at most, so 20,000 caps the sweeps near 120 M term updates (estimated 0.2–0.5 s); U0
 * builds 449 (flat) and 541 (grouped), the repo graphs 14 and 21, and a 2,000-leaf row 1,999. Leaves × edges does not bound it: two folders of 150 side by side need 22,500.
 */
export const CLEAR_CONSTRAINTS_MAX = 20_000;

/** A constraint short by no more than this many px counts as met. */
export const CLEAR_SLACK_PX = 0.01;

/** An edge whose ends differ in y by less than this many px is level and gets no line slots. */
export const CLEAR_LEVEL_PX = 1;

/**
 * The most projection sweeps the second solve runs, with each fan of lines split around a crossed box on one side of it.
 * U0 runs it on every layout without gain; 2,000 sweeps doubled its pass time and cleared no more repo drags than 100.
 */
export const CLEAR_RETRY_SWEEPS_MAX = 100;
