/** How far outside a leaf's box a straight line still counts as crossing it, and how wide a line's slot beside it is, in px. */
export const CLEAR_MARGIN_PX = 12;

/** The least gap between two boxes of one row the pass keeps, in px. */
export const CLEAR_ROW_GAP_PX = 20;

/** The share of its distance back to ELK's x every leaf moves after each sweep. */
export const CLEAR_PULL_BACK = 0.02;

/** The most projection sweeps one pass runs. */
export const CLEAR_SWEEPS_MAX = 2000;

/** How many sweeps run between two crossing counts of the keep-best selection. */
export const CLEAR_CHECK_EVERY = 25;

/** A kept state is at most max(this × the input's width, the input's width + `CLEAR_WIDTH_FLOOR_PX`) wide. */
export const CLEAR_WIDTH_FACTOR = 2;

/** The width cap's floor over the input's width, in px, so a tiny graph can spread. */
export const CLEAR_WIDTH_FLOOR_PX = 400;

/** Above this many leaves × edges the pass returns its input, so a huge package graph keeps its open time. */
export const CLEAR_PAIR_CAP = 200_000;

/** A constraint short by no more than this many px counts as met. */
export const CLEAR_SLACK_PX = 0.01;

/** An edge whose ends differ in y by less than this many px is level and gets no line slots. */
export const CLEAR_LEVEL_PX = 1;
