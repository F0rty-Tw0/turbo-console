import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { FrameRect, LeafLayout, NestedNode } from '../common/clear-lines.type.ts';
import { FOLDER_PADDING_PX, WRAPPER_ID_PREFIX } from '../common/graph.const.ts';
import { isElkLeaf } from './elk-flat-graph.util.ts';
import { valueAt } from './typed-array.util.ts';

/** The nodes under `parent`, a wrapper's children in its place. */
const nodesUnder = (
  parent: ElkNode,
  leafById: ReadonlyMap<string, number>,
  titleWidths: ReadonlyMap<string, number>
): NestedNode[] => {
  const cardOf = (id: string): NestedNode[] => {
    const leaf = leafById.get(id);

    if (leaf === undefined) return [];

    const card: NestedNode = { kind: 'card', leaf };

    return [card];
  };
  const nodesOf = (child: ElkNode): NestedNode[] => {
    const isLeaf = isElkLeaf(child);
    const isWrapper = child.id.startsWith(WRAPPER_ID_PREFIX);

    if (isLeaf) return cardOf(child.id);

    const children = nodesUnder(child, leafById, titleWidths);

    if (isWrapper) return children;

    if (children.length === 0) return [];

    const titleWidth = titleWidths.get(child.id) ?? 0;
    const folder: NestedNode = { kind: 'folder', id: child.id, titleWidth, children };

    return [folder];
  };
  const children = parent.children ?? [];

  return children.flatMap(nodesOf);
};

/** The root's children; a folder with no placed card is left out, a box missing from `titleWidths` has title width 0. */
export const nestedNodesOf = (graph: ElkNode, layout: LeafLayout, titleWidths: ReadonlyMap<string, number>): NestedNode[] => {
  const leafById = new Map(layout.ids.map((id, leaf): [string, number] => [id, leaf]));

  return nodesUnder(graph, leafById, titleWidths);
};

/** A card's box with the leaf x's `xs`. */
export const cardRectOf = (leaf: number, layout: LeafLayout, xs: Float64Array): FrameRect => {
  const x = valueAt(xs, leaf);
  const y = valueAt(layout.y, leaf);
  const halfWidth = valueAt(layout.width, leaf) / 2;
  const halfHeight = valueAt(layout.height, leaf) / 2;
  const rect: FrameRect = { x0: x - halfWidth, x1: x + halfWidth, y0: y - halfHeight, y1: y + halfHeight };

  return rect;
};

/** The frame around its children's rectangles: their extent, at least `titleWidth` wide (extra on the right), plus the folder padding. */
export const frameRectOf = (rects: FrameRect[], titleWidth: number): FrameRect => {
  const lefts = rects.map((rect) => rect.x0);
  const rights = rects.map((rect) => rect.x1);
  const tops = rects.map((rect) => rect.y0);
  const bottoms = rects.map((rect) => rect.y1);
  const left = Math.min(...lefts);
  const right = Math.max(...rights);
  const frame: FrameRect = {
    x0: left - FOLDER_PADDING_PX,
    x1: Math.max(right, left + titleWidth) + FOLDER_PADDING_PX,
    y0: Math.min(...tops) - FOLDER_PADDING_PX,
    y1: Math.max(...bottoms) + FOLDER_PADDING_PX
  };

  return frame;
};

/** A node's rectangle with the leaf x's `xs`: a card's box or a folder's frame. */
export const rectOf = (node: NestedNode, layout: LeafLayout, xs: Float64Array): FrameRect => {
  if (node.kind === 'card') return cardRectOf(node.leaf, layout, xs);

  const rects = node.children.map((child) => rectOf(child, layout, xs));

  return frameRectOf(rects, node.titleWidth);
};
