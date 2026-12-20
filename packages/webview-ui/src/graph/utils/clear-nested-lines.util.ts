import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { Positions } from '../../bridge/common/graph-state.type.ts';
import {
  CLEAR_CHECK_EVERY,
  CLEAR_MARGIN_PX,
  CLEAR_NESTED_BUDGET_MS,
  CLEAR_NESTED_REPAIR_MS,
  CLEAR_NESTED_REPAIR_SLACK_PX,
  CLEAR_NESTED_REPAIR_SWEEPS_MAX,
  CLEAR_NESTED_ROWS_MAX,
  CLEAR_NESTED_SHARES,
  CLEAR_PAIR_CAP,
  CLEAR_SLACK_PX,
  CLEAR_STALE_CHECKS_MAX,
  CLEAR_SWEEPS_MAX
} from '../common/clear-lines.const.ts';
import type { ConstraintList, LeafConstraints, LeafLayout, NestedNode } from '../common/clear-lines.type.ts';
import { addLineSlots, packedOf } from './clear-lines-constraints.util.ts';
import { clashesOf } from './frame-clashes.util.ts';
import { leafLayoutOf, movedPositionsOf, widthCapOf, widthOf } from './leaf-layout.util.ts';
import { crossingsOf } from './line-crossings.util.ts';
import { lineSidesOf } from './line-sides.util.ts';
import { nestedNodesOf } from './nested-frames.util.ts';
import { orderRowsOf } from './nested-order.util.ts';
import { pullBack, sweep } from './projection-sweep.util.ts';
import { valueAt } from './typed-array.util.ts';

/** One state of the leaf x's, kept or not by the keep-best selection. */
type Candidate = {
  readonly xs: Float64Array;
  /** Lines through a card itself. */
  readonly touches: number;
  /** Lines through a card grown by `CLEAR_MARGIN_PX`, those through the card itself included. */
  readonly crossings: number;
  readonly width: number;
};

/** What every check of one pass reads. */
type Solve = {
  readonly layout: LeafLayout;
  readonly nodes: NestedNode[];
  readonly input: Candidate;
  readonly inputClashes: ReadonlySet<string>;
  /** The rows that keep siblings apart and in order, and the line slots: one sweep runs the first, then the second. */
  readonly order: LeafConstraints;
  readonly slots: LeafConstraints;
  /** The ms since the pass began. */
  readonly elapsed: () => number;
};

const candidateOf = (layout: LeafLayout, xs: Float64Array): Candidate => {
  const touches = crossingsOf(layout, xs, 0);
  const crossings = crossingsOf(layout, xs, CLEAR_MARGIN_PX);
  const width = widthOf(layout, xs);
  const candidate: Candidate = { xs, touches, crossings, width };

  return candidate;
};

/** Fewest touches, tie → fewest crossings, tie → narrowest; the input wins a tie of both counts. */
const isBetter = (candidate: Candidate, best: Candidate, input: Candidate): boolean => {
  if (candidate.touches !== best.touches) return candidate.touches < best.touches;

  if (candidate.crossings !== best.crossings) return candidate.crossings < best.crossings;

  return best !== input && candidate.width < best.width;
};

/** A copy of `xs` swept over the order rows alone until they hold; none when they do not in time. */
const repairedOf = (solve: Solve, xs: Float64Array): Float64Array | undefined => {
  const repaired = xs.slice();

  for (let round = 1; round <= CLEAR_NESTED_REPAIR_SWEEPS_MAX; round++) {
    const worst = sweep(solve.order, repaired);
    const elapsedMs = solve.elapsed();

    if (elapsedMs > CLEAR_NESTED_REPAIR_MS) return undefined;

    if (worst <= CLEAR_NESTED_REPAIR_SLACK_PX) return repaired;
  }

  return undefined;
};

/** Whether cards or frames clash with the leaf x's `xs` that do not in the input. */
const hasNewClash = (solve: Solve, xs: Float64Array): boolean => {
  const clashes = clashesOf(solve.nodes, solve.layout, xs);

  return Array.from(clashes).some((key) => !solve.inputClashes.has(key));
};

/** The best of `best` and the `CLEAR_NESTED_SHARES` of the move to `repaired` that fit the width cap and add no clash. */
const bestShareOf = (solve: Solve, repaired: Float64Array, best: Candidate): Candidate => {
  const { layout, input } = solve;
  const widthCap = widthCapOf(input.width);
  let kept = best;

  for (const share of CLEAR_NESTED_SHARES) {
    const xs = layout.x.map((x, leaf) => x + share * (valueAt(repaired, leaf) - x));
    const width = widthOf(layout, xs);

    if (width > widthCap) continue;

    const candidate = candidateOf(layout, xs);
    const isGain = isBetter(candidate, kept, input);

    if (!isGain) continue;

    const isClashing = hasNewClash(solve, xs);

    if (isClashing) continue;

    kept = candidate;
  }

  return kept;
};

/**
 * Sweeps with pull-back toward the input's x; every `CLEAR_CHECK_EVERY` sweeps, and once settled, repairs a copy and keeps
 * its best share. Stops at a check: once settled, at no crossing, after `CLEAR_STALE_CHECKS_MAX` repaired checks in a row
 * that keep the best, or late.
 */
const bestOf = (solve: Solve): Candidate => {
  const { layout, input, order, slots } = solve;
  const xs = layout.x.slice();
  let best = input;
  let staleChecks = 0;

  for (let round = 1; round <= CLEAR_SWEEPS_MAX; round++) {
    const worstOrder = sweep(order, xs);
    const worstSlot = sweep(slots, xs);
    const worst = Math.max(worstOrder, worstSlot);
    const isSettled = worst <= CLEAR_SLACK_PX;
    const isCheck = isSettled || round % CLEAR_CHECK_EVERY === 0;

    if (isCheck) {
      const repaired = repairedOf(solve, xs);

      if (repaired !== undefined) {
        const kept = bestShareOf(solve, repaired, best);
        const nextStale = staleChecks + 1;

        staleChecks = kept === best ? nextStale : 0;
        best = kept;
      }

      const isStale = staleChecks >= CLEAR_STALE_CHECKS_MAX;
      const elapsedMs = solve.elapsed();
      const isLate = elapsedMs > CLEAR_NESTED_BUDGET_MS;
      const isDone = isSettled || best.crossings === 0 || isStale || isLate;

      if (isDone) break;
    }

    pullBack(xs, layout.x);
  }

  return best;
};

const slotsOf = (layout: LeafLayout): LeafConstraints => {
  const list: ConstraintList = { starts: [], leaves: [], coefficients: [], bounds: [] };
  const sides = lineSidesOf(layout);

  addLineSlots(list, layout, sides, Infinity);

  return packedOf(list);
};

/**
 * Moves the cards of a nested graph along x only, so fewer straight centre-to-centre lines run through cards, and no pair
 * of cards or folder frames clashes that did not in `positions`. `titleWidths` holds each folder's title width by id; `now`
 * reads a clock in ms. `positions` itself comes back when no line runs through or within `CLEAR_MARGIN_PX` of a card, when
 * cards × links pass `CLEAR_PAIR_CAP` or the order rows `CLEAR_NESTED_ROWS_MAX`, and when no better state is found.
 */
export const clearNestedLinesOf = (
  graph: ElkNode,
  titleWidths: ReadonlyMap<string, number>,
  positions: Positions,
  now: () => number
): Positions => {
  const start = now();
  const elapsed = (): number => now() - start;
  const layout = leafLayoutOf(graph, positions);
  const pairs = layout.ids.length * layout.sources.length;

  if (pairs > CLEAR_PAIR_CAP) return positions;

  const input = candidateOf(layout, layout.x);

  if (input.crossings === 0) return positions;

  const nodes = nestedNodesOf(graph, layout, titleWidths);
  const rows = orderRowsOf(nodes, layout, CLEAR_NESTED_ROWS_MAX);

  if (rows === undefined) return positions;

  const inputClashes = clashesOf(nodes, layout, layout.x);
  const solve: Solve = { layout, nodes, input, inputClashes, order: packedOf(rows), slots: slotsOf(layout), elapsed };
  const best = bestOf(solve);

  if (best === input) return positions;

  return movedPositionsOf(positions, layout, best.xs);
};
