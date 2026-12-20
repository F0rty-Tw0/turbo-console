import type { LeafLayout } from '../common/clear-lines.type.ts';
import { valueAt } from './typed-array.util.ts';

/** The leaf boxes of one state, grown by the margin, by leaf index. */
type Boxes = {
  readonly left: Float64Array;
  readonly right: Float64Array;
  readonly top: Float64Array;
  readonly bottom: Float64Array;
};

/** An edge's straight line: its two leaf indices, its start and its run. */
type Line = {
  readonly source: number;
  readonly target: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
};

const boxesOf = (layout: LeafLayout, xs: Float64Array, margin: number): Boxes => {
  const halfWidthOf = (index: number): number => valueAt(layout.width, index) / 2 + margin;
  const halfHeightOf = (index: number): number => valueAt(layout.height, index) / 2 + margin;
  const left = xs.map((x, index) => x - halfWidthOf(index));
  const right = xs.map((x, index) => x + halfWidthOf(index));
  const top = layout.y.map((y, index) => y - halfHeightOf(index));
  const bottom = layout.y.map((y, index) => y + halfHeightOf(index));
  const boxes: Boxes = { left, right, top, bottom };

  return boxes;
};

const lineOf = (layout: LeafLayout, xs: Float64Array, link: number): Line => {
  const source = valueAt(layout.sources, link);
  const target = valueAt(layout.targets, link);
  const x = valueAt(xs, source);
  const y = valueAt(layout.y, source);
  const line: Line = { source, target, x, y, dx: valueAt(xs, target) - x, dy: valueAt(layout.y, target) - y };

  return line;
};

/** The line parameter where it enters the slab `[low, high]` of one axis: −∞ when it runs inside it, +∞ when outside. */
const enterOf = (start: number, delta: number, low: number, high: number): number => {
  const isOutside = start < low || start > high;

  if (delta === 0 && isOutside) return Infinity;

  if (delta === 0) return -Infinity;

  return Math.min((low - start) / delta, (high - start) / delta);
};

/** The line parameter where it leaves the slab `[low, high]` of one axis: +∞ when it runs inside it, −∞ when outside. */
const leaveOf = (start: number, delta: number, low: number, high: number): number => {
  const isOutside = start < low || start > high;

  if (delta === 0 && isOutside) return -Infinity;

  if (delta === 0) return Infinity;

  return Math.max((low - start) / delta, (high - start) / delta);
};

/**
 * Whether the segment meets leaf `leaf`'s box, edges included (slab test). Runs for every (line, leaf) pair, so it
 * reads with `?? 0` in place, not through `valueAt`; see `projection-sweep.util.ts` for the measured cost.
 */
const crosses = (line: Line, boxes: Boxes, leaf: number): boolean => {
  const left = boxes.left[leaf] ?? 0;
  const right = boxes.right[leaf] ?? 0;
  const top = boxes.top[leaf] ?? 0;
  const bottom = boxes.bottom[leaf] ?? 0;
  const enterX = enterOf(line.x, line.dx, left, right);
  const enterY = enterOf(line.y, line.dy, top, bottom);
  const leaveX = leaveOf(line.x, line.dx, left, right);
  const leaveY = leaveOf(line.y, line.dy, top, bottom);

  return Math.max(0, enterX, enterY) <= Math.min(1, leaveX, leaveY);
};

/** How many lines cross each leaf's box grown by `margin`, with the leaf x's `xs`, by leaf index; an edge's own ends never count. */
export const crossingsByLeafOf = (layout: LeafLayout, xs: Float64Array, margin: number): Int32Array => {
  const boxes = boxesOf(layout, xs, margin);
  const count = xs.length;
  const crossings = new Int32Array(count);

  for (let link = 0; link < layout.sources.length; link++) {
    const line = lineOf(layout, xs, link);

    for (let leaf = 0; leaf < count; leaf++) {
      const isEnd = leaf === line.source || leaf === line.target;

      if (isEnd) continue;

      const isCrossed = crosses(line, boxes, leaf);

      if (isCrossed) {
        crossings[leaf] = (crossings[leaf] ?? 0) + 1;
      }
    }
  }

  return crossings;
};

/** How many (edge, leaf) pairs have the edge's straight centre-to-centre line through the leaf's box grown by `margin`, with the leaf x's `xs`. */
export const crossingsOf = (layout: LeafLayout, xs: Float64Array, margin: number): number => {
  const crossings = crossingsByLeafOf(layout, xs, margin);

  return crossings.reduce((sum, count) => sum + count, 0);
};
