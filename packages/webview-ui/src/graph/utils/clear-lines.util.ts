import type { ElkNode } from 'elkjs/lib/elk-api.js';

import { constraintsOf } from './clear-lines-spacing.util.ts';
import { crossingsOf, leafLayoutOf } from './line-crossings.util.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import {
  CLEAR_CHECK_EVERY,
  CLEAR_MARGIN_PX,
  CLEAR_PAIR_CAP,
  CLEAR_PULL_BACK,
  CLEAR_SLACK_PX,
  CLEAR_SWEEPS_MAX,
  CLEAR_WIDTH_FACTOR,
  CLEAR_WIDTH_FLOOR_PX
} from '../common/clear-lines.const.ts';
import type { LeafConstraints, LeafLayout } from '../common/clear-lines.type.ts';

/** One state of the leaf x's, kept or not by the keep-best selection. */
type Candidate = {
  readonly xs: Float64Array;
  readonly crossings: number;
  readonly width: number;
};

type PositionEntry = [string, Position];

/** The x-extent of the leaf boxes. */
const widthOf = (layout: LeafLayout, xs: Float64Array): number => {
  let left = Infinity;
  let right = -Infinity;

  xs.forEach((x, leaf) => {
    const halfWidth = (layout.width[leaf] ?? 0) / 2;

    left = Math.min(left, x - halfWidth);
    right = Math.max(right, x + halfWidth);
  });

  return right - left;
};

const candidateOf = (layout: LeafLayout, xs: Float64Array): Candidate => {
  const crossings = crossingsOf(layout, xs, CLEAR_MARGIN_PX);
  const width = widthOf(layout, xs);
  const candidate: Candidate = { xs, crossings, width };

  return candidate;
};

/** Σ coefficient × x over the terms of constraint `index`. */
const valueOf = (constraints: LeafConstraints, xs: Float64Array, index: number): number => {
  const end = constraints.starts[index + 1] ?? 0;
  let value = 0;

  for (let term = constraints.starts[index] ?? 0; term < end; term++) {
    value += (constraints.coefficients[term] ?? 0) * (xs[constraints.leaves[term] ?? 0] ?? 0);
  }

  return value;
};

/** Moves every term of constraint `index` by `step` × its coefficient. */
const shift = (constraints: LeafConstraints, xs: Float64Array, index: number, step: number): void => {
  const end = constraints.starts[index + 1] ?? 0;

  for (let term = constraints.starts[index] ?? 0; term < end; term++) {
    const leaf = constraints.leaves[term] ?? 0;

    xs[leaf] = (xs[leaf] ?? 0) + step * (constraints.coefficients[term] ?? 0);
  }
};

/** One projection sweep over the constraints in build order: each one short by d > slack moves its terms by d × k / Σk². Returns the largest d met. */
const sweep = (constraints: LeafConstraints, xs: Float64Array): number => {
  let worst = 0;

  for (let index = 0; index < constraints.bounds.length; index++) {
    const value = valueOf(constraints, xs, index);
    const shortfall = (constraints.bounds[index] ?? 0) - value;

    if (shortfall <= CLEAR_SLACK_PX) continue;

    worst = Math.max(worst, shortfall);
    shift(constraints, xs, index, shortfall / (constraints.norms[index] ?? 1));
  }

  return worst;
};

const pullBack = (xs: Float64Array, origin: Float64Array): void => {
  origin.forEach((x, leaf) => {
    xs[leaf] = (xs[leaf] ?? 0) + CLEAR_PULL_BACK * (x - (xs[leaf] ?? 0));
  });
};

/** Fewest crossings within the width cap, tie → narrowest; the input stays best until a state crosses fewer boxes. */
const betterOf = (best: Candidate, candidate: Candidate, input: Candidate, widthCap: number): Candidate => {
  const isFewer = candidate.crossings < best.crossings;
  const isNarrowerTie = candidate.crossings === best.crossings && candidate.width < best.width && best !== input;

  if (candidate.width > widthCap) return best;

  return isFewer || isNarrowerTie ? candidate : best;
};

/** Sweeps with pull-back toward ELK's x; every `CLEAR_CHECK_EVERY` sweeps, and once settled or at the last, keeps the best state. */
const bestOf = (layout: LeafLayout, constraints: LeafConstraints, input: Candidate): Candidate => {
  const widthCap = Math.max(CLEAR_WIDTH_FACTOR * input.width, input.width + CLEAR_WIDTH_FLOOR_PX);
  const xs = layout.x.slice();
  let best = input;

  for (let round = 1; round <= CLEAR_SWEEPS_MAX; round++) {
    const worst = sweep(constraints, xs);
    const isSettled = worst <= CLEAR_SLACK_PX;
    const isCheck = isSettled || round % CLEAR_CHECK_EVERY === 0 || round === CLEAR_SWEEPS_MAX;

    if (isCheck) {
      const candidate = candidateOf(layout, xs.slice());

      best = betterOf(best, candidate, input, widthCap);
    }

    if (isSettled || best.crossings === 0) break;

    pullBack(xs, layout.x);
  }

  return best;
};

/**
 * Moves package leaves along x only, so ELK's layers hold, until straight centre-to-centre lines clear other boxes by
 * `CLEAR_MARGIN_PX`: row-order, folder-order and line-slot constraints solved by projection sweeps (spec §Design 2).
 * Keep-best counts each checked state before that sweep's pull-back (the spec leaves the order open; after it the slots
 * sit inside the margin again). The result never crosses more boxes than the input and stays within the width cap; the
 * input comes back as it is when it crosses nothing, when nothing better is found, when leaves × edges pass
 * `CLEAR_PAIR_CAP`, or when the constraints would pass `CLEAR_CONSTRAINTS_MAX`.
 */
export const clearLinesOf = (graph: ElkNode, positions: Positions): Positions => {
  const layout = leafLayoutOf(graph, positions);
  const pairs = layout.ids.length * layout.sources.length;

  if (pairs > CLEAR_PAIR_CAP) return positions;

  const input = candidateOf(layout, layout.x);

  if (input.crossings === 0) return positions;

  const constraints = constraintsOf(layout);

  if (constraints === undefined) return positions;

  const best = bestOf(layout, constraints, input);

  if (best === input) return positions;

  const movedOf = (id: string, leaf: number): PositionEntry => {
    const centre: Position = { x: best.xs[leaf] ?? 0, y: layout.y[leaf] ?? 0 };

    return [id, centre];
  };
  const moved = Object.fromEntries(layout.ids.map(movedOf));
  const cleared: Positions = { ...positions, ...moved };

  return cleared;
};
