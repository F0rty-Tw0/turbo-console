import type { ElkNode } from 'elkjs/lib/elk-api.js';

import { constraintsOf } from './clear-lines-constraints.util.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { crossingsByLeafOf, crossingsOf } from './line-crossings.util.ts';
import { fanSidesOf, lineSidesOf } from './line-sides.util.ts';
import { pullBack, sweep } from './projection-sweep.util.ts';
import { valueAt } from './typed-array.util.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import {
  CLEAR_BUDGET_MS,
  CLEAR_CHECK_EVERY,
  CLEAR_MARGIN_PX,
  CLEAR_PAIR_CAP,
  CLEAR_RETRY_SWEEPS_MAX,
  CLEAR_SLACK_PX,
  CLEAR_STALE_CHECKS_MAX,
  CLEAR_SWEEPS_MAX,
  CLEAR_WIDTH_FACTOR,
  CLEAR_WIDTH_FLOOR_PX
} from '../common/clear-lines.const.ts';
import type { LeafConstraints, LeafLayout } from '../common/clear-lines.type.ts';

/** One state of the leaf x's, kept or not by the keep-best selection. */
type Candidate = {
  readonly xs: Float64Array;
  readonly crossings: number;
  /** Lines through a box itself, no margin: what the reader sees touch it. */
  readonly touches: number;
  readonly width: number;
};

type PositionEntry = [string, Position];

/** What both solves share: the leaves, the input state and whether the pass's time budget is spent. */
type Solve = {
  readonly layout: LeafLayout;
  readonly input: Candidate;
  readonly isLate: () => boolean;
};

const widthOf = (layout: LeafLayout, xs: Float64Array): number => {
  let left = Infinity;
  let right = -Infinity;

  xs.forEach((x, leaf) => {
    const halfWidth = valueAt(layout.width, leaf) / 2;

    left = Math.min(left, x - halfWidth);
    right = Math.max(right, x + halfWidth);
  });

  return right - left;
};

/** Lines through the boxes themselves; not counted (∞) past `crossingsMax` crossings, where the state cannot be kept anyway. */
const touchesOf = (layout: LeafLayout, xs: Float64Array, crossings: number, crossingsMax: number): number => {
  if (crossings > crossingsMax) return Infinity;

  return crossingsOf(layout, xs, 0);
};

const candidateOf = (layout: LeafLayout, xs: Float64Array, crossingsMax = Infinity): Candidate => {
  const crossings = crossingsOf(layout, xs, CLEAR_MARGIN_PX);
  const touches = touchesOf(layout, xs, crossings, crossingsMax);
  const width = widthOf(layout, xs);
  const candidate: Candidate = { xs, crossings, touches, width };

  return candidate;
};

/**
 * Fewest crossings within the width cap, tie → fewest touches, tie → narrowest; the input stays best until a state
 * crosses fewer boxes or, as many, touches fewer.
 */
const betterOf = (best: Candidate, candidate: Candidate, input: Candidate, widthCap: number): Candidate => {
  const isFewer = candidate.crossings < best.crossings;
  const isTie = candidate.crossings === best.crossings;
  const isFewerTouches = isTie && candidate.touches < best.touches;
  const isNarrowerTie = isTie && candidate.touches === best.touches && candidate.width < best.width && best !== input;

  if (candidate.width > widthCap) return best;

  return isFewer || isFewerTouches || isNarrowerTie ? candidate : best;
};

const widthCapOf = (input: Candidate): number => Math.max(CLEAR_WIDTH_FACTOR * input.width, input.width + CLEAR_WIDTH_FLOOR_PX);

/**
 * Sweeps with pull-back toward ELK's x; every `CLEAR_CHECK_EVERY` sweeps, and once settled or at the last, keeps the best
 * state. Stops once settled, at no crossing, after `CLEAR_STALE_CHECKS_MAX` checks in a row that keep the best, or late.
 */
const bestOf = (solve: Solve, constraints: LeafConstraints, sweepsMax: number): Candidate => {
  const { layout, input } = solve;
  const widthCap = widthCapOf(input);
  const xs = layout.x.slice();
  let best = input;
  let staleChecks = 0;

  for (let round = 1; round <= sweepsMax; round++) {
    const worst = sweep(constraints, xs);
    const isSettled = worst <= CLEAR_SLACK_PX;
    const isCheck = isSettled || round % CLEAR_CHECK_EVERY === 0 || round === sweepsMax;

    if (isCheck) {
      const candidate = candidateOf(layout, xs.slice(), best.crossings);
      const kept = betterOf(best, candidate, input, widthCap);
      const isGain = kept !== best;
      const nextStale = staleChecks + 1;

      staleChecks = isGain ? 0 : nextStale;
      best = kept;
    }

    const isStale = staleChecks >= CLEAR_STALE_CHECKS_MAX;
    const isLate = solve.isLate();
    const isDone = isSettled || best.crossings === 0 || isStale || isLate;

    if (isDone) break;

    pullBack(xs, layout.x);
  }

  return best;
};

/** The best state with the lines on `sides`; none when the constraints would pass `CLEAR_CONSTRAINTS_MAX`. */
const solvedOf = (solve: Solve, sides: Int8Array, sweepsMax: number): Candidate | undefined => {
  const constraints = constraintsOf(solve.layout, sides);

  if (constraints === undefined) return undefined;

  return bestOf(solve, constraints, sweepsMax);
};

/**
 * The better of `first` and a second solve with every fan of lines split around a box `first` still crosses put on one
 * side of it. A box dragged into a fan near its shared end has no room between the lines, so the first solve keeps
 * crossing there; with no crossing left, late, or with no such fan the second solve is skipped.
 */
const retriedOf = (solve: Solve, sides: Int8Array, first: Candidate): Candidate => {
  const { layout, input } = solve;
  const isLate = solve.isLate();

  if (first.crossings === 0 || isLate) return first;

  const crossings = crossingsByLeafOf(layout, first.xs, CLEAR_MARGIN_PX);
  const crossed = layout.ids.map((_, leaf) => leaf).filter((leaf) => valueAt(crossings, leaf) > 0);
  const fanned = fanSidesOf(layout, sides, crossed);

  if (fanned === sides) return first;

  const second = solvedOf(solve, fanned, CLEAR_RETRY_SWEEPS_MAX) ?? first;

  return betterOf(first, second, input, widthCapOf(input));
};

/**
 * Moves package leaves along x only, so ELK's layers hold, until straight centre-to-centre lines clear other boxes by
 * `CLEAR_MARGIN_PX`: row-order, folder-order and line-slot constraints solved by projection sweeps (spec §Design 2).
 * Each slot keeps the side of its box the input puts the line on; when crossings remain, a shorter second solve puts each
 * fan split around a still-crossed box on one side of it (`retriedOf`). Keep-best counts each checked state before that
 * sweep's pull-back (the spec leaves the order open; after it the slots sit inside the margin again), ties broken by the
 * lines touching a box itself. Both solves share one `CLEAR_BUDGET_MS` budget on the `now` clock (ms) and keep the best
 * state found when it runs out. The result never crosses more boxes than the input and stays within the width cap; the input comes back as it is
 * when it crosses nothing, when nothing better is found, when leaves × edges pass `CLEAR_PAIR_CAP`, or when the
 * constraints would pass `CLEAR_CONSTRAINTS_MAX`.
 */
export const clearLinesOf = (graph: ElkNode, positions: Positions, now: () => number): Positions => {
  const deadline = now() + CLEAR_BUDGET_MS;
  const isLate = (): boolean => now() > deadline;
  const layout = leafLayoutOf(graph, positions);
  const pairs = layout.ids.length * layout.sources.length;

  if (pairs > CLEAR_PAIR_CAP) return positions;

  const input = candidateOf(layout, layout.x);

  if (input.crossings === 0) return positions;

  const sides = lineSidesOf(layout);
  const solve: Solve = { layout, input, isLate };
  const first = solvedOf(solve, sides, CLEAR_SWEEPS_MAX);

  if (first === undefined) return positions;

  const best = retriedOf(solve, sides, first);

  if (best === input) return positions;

  const movedOf = (id: string, leaf: number): PositionEntry => {
    const centre: Position = { x: valueAt(best.xs, leaf), y: valueAt(layout.y, leaf) };

    return [id, centre];
  };
  const moved = Object.fromEntries(layout.ids.map(movedOf));
  const cleared: Positions = { ...positions, ...moved };

  return cleared;
};
