import { CLEAR_PULL_BACK, CLEAR_SLACK_PX } from '../common/clear-lines.const.ts';
import type { LeafConstraints } from '../common/clear-lines.type.ts';

/*
 * The sweep loops read with `?? 0` in place, not through `valueAt`: under vitest an imported function is called
 * through a module-object getter, and that call in these loops made the U0 pass 7 ms → 50 ms and a 50-package one
 * 48 ms → 437 ms (2026-12-15).
 */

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
export const sweep = (constraints: LeafConstraints, xs: Float64Array): number => {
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

/** Moves every leaf `CLEAR_PULL_BACK` of its way back to `origin`. */
export const pullBack = (xs: Float64Array, origin: Float64Array): void => {
  origin.forEach((x, leaf) => {
    xs[leaf] = (xs[leaf] ?? 0) + CLEAR_PULL_BACK * (x - (xs[leaf] ?? 0));
  });
};
