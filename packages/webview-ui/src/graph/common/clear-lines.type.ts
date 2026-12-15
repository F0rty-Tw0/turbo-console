/** The placed leaves of a graph by index, in depth-first child order, with the edges between them as index pairs. */
export type LeafLayout = {
  readonly ids: string[];
  /** Each leaf's centre x, as the input placed it. */
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly width: Float64Array;
  readonly height: Float64Array;
  /** Each leaf's index in `folderIds`: its nearest ancestor that is neither a wrapper nor the root; −1 for none. */
  readonly folder: Int32Array;
  readonly folderIds: string[];
  readonly sources: Int32Array;
  readonly targets: Int32Array;
};

/**
 * Linear constraints `Σ coefficient × x[leaf] ≥ bound` on the leaf x's. Constraint `i` owns the terms from `starts[i]` up
 * to `starts[i + 1]`; `norms[i]` is the sum of its squared coefficients.
 */
export type LeafConstraints = {
  readonly starts: Int32Array;
  readonly leaves: Int32Array;
  readonly coefficients: Float64Array;
  readonly bounds: Float64Array;
  readonly norms: Float64Array;
};
