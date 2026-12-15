import type { StraightLines } from './straight-lines.type.ts';

const PKG_FLAT_BASELINE: StraightLines = { crossings: 17, width: 649.9954376220703 };

const PKG_GROUPED_BASELINE: StraightLines = { crossings: 27, width: 904.1015243530273 };

/**
 * Straight centre-to-centre line crossings (inset 2) and leaf x-extent of the U0 package views, as real elkjs laid them
 * out at commit 5edd08ec with the current `ELK_OPTIONS` (nodePlacement SIMPLE), before any line-clearing pass.
 */
export const U0_BASELINE: Record<'pkgFlat' | 'pkgGrouped', StraightLines> = {
  pkgFlat: PKG_FLAT_BASELINE,
  pkgGrouped: PKG_GROUPED_BASELINE
};
