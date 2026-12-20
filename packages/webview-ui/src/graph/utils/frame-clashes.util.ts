import { CLASH_SLACK_PX } from '../common/clear-lines.const.ts';
import type { FrameRect, LeafLayout, NestedNode } from '../common/clear-lines.type.ts';
import { cardRectOf, frameRectOf } from './nested-frames.util.ts';

/** A node's rectangle in a list where children come before their folder: the nodes inside it sit from `first` up to itself. */
type PlacedRect = {
  readonly rect: FrameRect;
  readonly first: number;
};

/** Appends the rectangles of the nodes inside `node`, then its own, each worked out once. Returns its own. */
const addRects = (placed: PlacedRect[], node: NestedNode, layout: LeafLayout, xs: Float64Array): FrameRect => {
  const first = placed.length;

  if (node.kind === 'card') {
    const rect = cardRectOf(node.leaf, layout, xs);

    placed.push({ rect, first });

    return rect;
  }

  const rects = node.children.map((child) => addRects(placed, child, layout, xs));
  const rect = frameRectOf(rects, node.titleWidth);

  placed.push({ rect, first });

  return rect;
};

const isClash = (a: FrameRect, b: FrameRect): boolean => {
  const left = Math.max(a.x0, b.x0);
  const right = Math.min(a.x1, b.x1);

  if (right - left <= CLASH_SLACK_PX) return false;

  const top = Math.max(a.y0, b.y0);
  const bottom = Math.min(a.y1, b.y1);

  return bottom - top > CLASH_SLACK_PX;
};

/**
 * One key per clashing pair of cards and frames with the leaf x's `xs`; a node inside a frame never clashes with it. A key
 * is the pair's places in the tree, so it is the same across calls for the same `nodes`.
 */
export const clashesOf = (nodes: NestedNode[], layout: LeafLayout, xs: Float64Array): ReadonlySet<string> => {
  const placed: PlacedRect[] = [];
  const clashes = new Set<string>();

  for (const node of nodes) {
    addRects(placed, node, layout, xs);
  }

  for (const [index, { rect, first }] of placed.entries()) {
    for (let other = 0; other < first; other++) {
      const before = placed[other];

      if (before === undefined) continue;

      const isPair = isClash(before.rect, rect);

      if (isPair) {
        clashes.add(`${other}|${index}`);
      }
    }
  }

  return clashes;
};
