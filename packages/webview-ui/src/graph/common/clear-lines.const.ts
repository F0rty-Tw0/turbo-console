/** How far outside a leaf's box a straight line still counts as crossing it, and how wide a line's slot beside it is, in px. */
export const CLEAR_MARGIN_PX = 12;

/** The least gap between two boxes of one row the pass keeps, in px. */
export const CLEAR_ROW_GAP_PX = 20;

/** The share of its distance back to the input's x every leaf moves after each sweep. */
export const CLEAR_PULL_BACK = 0.02;

/** The most projection sweeps the package pass's first solve and the folder-safe pass's one solve run. */
export const CLEAR_SWEEPS_MAX = 2000;

/**
 * How many sweeps run between two crossing counts of the keep-best selection. A count reads the swept state before that
 * sweep's pull-back: after it every pulled slot sits inside the margin again, so no state would ever beat the input.
 */
export const CLEAR_CHECK_EVERY = 25;

/** A solve stops after this many crossing counts in a row that keep the best state: a dense graph never settles. */
export const CLEAR_STALE_CHECKS_MAX = 8;

/** The wall-clock time the package pass may take, both solves included, in ms; past it the pass keeps the best state so far. */
export const CLEAR_BUDGET_MS = 50;

/** A kept state is at most max(this × the input's width, the input's width + `CLEAR_WIDTH_FLOOR_PX`) wide. */
export const CLEAR_WIDTH_FACTOR = 2;

/** The width cap's floor over the input's width, in px, so a tiny graph can spread. */
export const CLEAR_WIDTH_FLOOR_PX = 400;

/** Above this many leaves × edges the pass returns its input, so a huge package graph keeps its open time. */
export const CLEAR_PAIR_CAP = 200_000;

/**
 * Above this many constraints the package pass returns its input, and the build stops there. A build near the cap takes about
 * 7 ms and one sweep about 0.8 ms, so both solves still reach crossing checks inside `CLEAR_BUDGET_MS`. Leaves × edges
 * does not bound the count: two folders of 150 side by side need 22,500.
 */
export const CLEAR_CONSTRAINTS_MAX = 20_000;

/** A constraint short by no more than this many px counts as met. */
export const CLEAR_SLACK_PX = 0.01;

/** An edge whose ends differ in y by less than this many px is level and gets no line slots. */
export const CLEAR_LEVEL_PX = 1;

/**
 * The most projection sweeps the package pass's second solve runs, with each fan of lines split around a crossed box on one side of it.
 * 100 clear the repo drag cases; more add time without clearing more.
 */
export const CLEAR_RETRY_SWEEPS_MAX = 100;

/** Two boxes or frames clash when they overlap by more than this many px in both x and y. */
export const CLASH_SLACK_PX = 1;

/** The wall-clock time the folder-safe pass may sweep, in ms; read only at a check, so one check always runs. */
export const CLEAR_NESTED_BUDGET_MS = 200;

/** A state whose repair is still going this many ms into the folder-safe pass is dropped. */
export const CLEAR_NESTED_REPAIR_MS = 400;

/** Above this many order rows the folder-safe pass returns its input, and the build stops there. */
export const CLEAR_NESTED_ROWS_MAX = 150_000;

/** The most sweeps over the order rows alone that repair one state. */
export const CLEAR_NESTED_REPAIR_SWEEPS_MAX = 400;

/** A state counts as repaired once no order row was short by more than this many px in a sweep. */
export const CLEAR_NESTED_REPAIR_SLACK_PX = 0.5;

/** The shares of its move from the input each repaired state is tried at. */
export const CLEAR_NESTED_SHARES = [1, 0.75, 0.5, 0.25];
