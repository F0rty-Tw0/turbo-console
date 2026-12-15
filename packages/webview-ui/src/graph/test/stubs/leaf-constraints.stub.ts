import type { LeafConstraints } from '../../common/clear-lines.type.ts';

/** One constraint, `x[1] − x[0] ≥ 10`: leaf 1 at least 10 px right of leaf 0. */
export const ONE_GAP_CONSTRAINTS_STUB: LeafConstraints = {
  starts: Int32Array.from([0, 2]),
  leaves: Int32Array.from([1, 0]),
  coefficients: Float64Array.from([1, -1]),
  bounds: Float64Array.from([10]),
  norms: Float64Array.from([2])
};
