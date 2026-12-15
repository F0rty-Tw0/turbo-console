import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import { isElkLeaf } from './elk-flat-graph.util.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import { WRAPPER_ID_PREFIX } from '../common/graph.const.ts';

type PlacedLeaf = {
  readonly leaf: ElkNode;
  readonly centre: number[];
  readonly folder: number;
};

type Link = [number, number];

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

const NO_FOLDER = -1;

/** The edges of `graph` at every depth: a packed input keeps its edges in wrapper compounds and leaves the root's empty. */
export const leafEdgesOf = (graph: ElkNode): ElkEdge[] => {
  const own = graph.edges ?? [];
  const children = graph.children ?? [];
  const below = children.flatMap(leafEdgesOf);

  return [...own, ...below];
};

/** Every leaf under `node` with a centre; a compound that is neither a wrapper nor the root is the folder of the leaves below it. */
const placedLeavesOf = (node: ElkNode, folder: number, positions: Positions, folderIds: string[]): PlacedLeaf[] => {
  const leafOf = (leaf: ElkNode): PlacedLeaf[] => {
    const centre = positions[leaf.id];

    if (centre === undefined) return [];

    const placed: PlacedLeaf = { leaf, centre: [centre.x, centre.y], folder };

    return [placed];
  };
  const placedOf = (child: ElkNode): PlacedLeaf[] => {
    const isLeaf = isElkLeaf(child);
    const isWrapper = child.id.startsWith(WRAPPER_ID_PREFIX);

    if (isLeaf) return leafOf(child);

    if (isWrapper) return placedLeavesOf(child, folder, positions, folderIds);

    const childFolder = folderIds.push(child.id) - 1;

    return placedLeavesOf(child, childFolder, positions, folderIds);
  };
  const children = node.children ?? [];

  return children.flatMap(placedOf);
};

/** The edges between two different placed leaves, as index pairs in edge order. */
const linksOf = (graph: ElkNode, ids: string[]): Link[] => {
  const indexById = new Map(ids.map((id, index): [string, number] => [id, index]));
  const linkOf = (edge: ElkEdge): Link[] => {
    const [sourceId = ''] = edge.sources;
    const [targetId = ''] = edge.targets;
    const source = indexById.get(sourceId);
    const target = indexById.get(targetId);

    if (source === undefined || target === undefined) return [];

    if (source === target) return [];

    return [[source, target]];
  };

  return leafEdgesOf(graph).flatMap(linkOf);
};

/** The leaves of `graph` that have a centre in `positions`, sized from `graph`, and the edges between them, by index. */
export const leafLayoutOf = (graph: ElkNode, positions: Positions): LeafLayout => {
  const folderIds: string[] = [];
  const placed = placedLeavesOf(graph, NO_FOLDER, positions, folderIds);
  const ids = placed.map((entry) => entry.leaf.id);
  const links = linksOf(graph, ids);
  const x = Float64Array.from(placed, (entry) => entry.centre[0] ?? 0);
  const y = Float64Array.from(placed, (entry) => entry.centre[1] ?? 0);
  const width = Float64Array.from(placed, (entry) => entry.leaf.width ?? 0);
  const height = Float64Array.from(placed, (entry) => entry.leaf.height ?? 0);
  const folder = Int32Array.from(placed, (entry) => entry.folder);
  const sources = Int32Array.from(links, (link) => link[0]);
  const targets = Int32Array.from(links, (link) => link[1]);
  const layout: LeafLayout = { ids, x, y, width, height, folder, folderIds, sources, targets };

  return layout;
};

const boxesOf = (layout: LeafLayout, xs: Float64Array, margin: number): Boxes => {
  const halfWidthOf = (index: number): number => (layout.width[index] ?? 0) / 2 + margin;
  const halfHeightOf = (index: number): number => (layout.height[index] ?? 0) / 2 + margin;
  const left = xs.map((x, index) => x - halfWidthOf(index));
  const right = xs.map((x, index) => x + halfWidthOf(index));
  const top = layout.y.map((y, index) => y - halfHeightOf(index));
  const bottom = layout.y.map((y, index) => y + halfHeightOf(index));
  const boxes: Boxes = { left, right, top, bottom };

  return boxes;
};

const lineOf = (layout: LeafLayout, xs: Float64Array, link: number): Line => {
  const source = layout.sources[link] ?? 0;
  const target = layout.targets[link] ?? 0;
  const x = xs[source] ?? 0;
  const y = layout.y[source] ?? 0;
  const line: Line = { source, target, x, y, dx: (xs[target] ?? 0) - x, dy: (layout.y[target] ?? 0) - y };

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

/** Whether the segment meets leaf `leaf`'s box, edges included (slab test). */
const crosses = (line: Line, boxes: Boxes, leaf: number): boolean => {
  const enterX = enterOf(line.x, line.dx, boxes.left[leaf] ?? 0, boxes.right[leaf] ?? 0);
  const enterY = enterOf(line.y, line.dy, boxes.top[leaf] ?? 0, boxes.bottom[leaf] ?? 0);
  const leaveX = leaveOf(line.x, line.dx, boxes.left[leaf] ?? 0, boxes.right[leaf] ?? 0);
  const leaveY = leaveOf(line.y, line.dy, boxes.top[leaf] ?? 0, boxes.bottom[leaf] ?? 0);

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

      if (isCrossed) crossings[leaf] = (crossings[leaf] ?? 0) + 1;
    }
  }

  return crossings;
};

/** How many (edge, leaf) pairs have the edge's straight centre-to-centre line through the leaf's box grown by `margin`, with the leaf x's `xs`. */
export const crossingsOf = (layout: LeafLayout, xs: Float64Array, margin: number): number => {
  const crossings = crossingsByLeafOf(layout, xs, margin);

  return crossings.reduce((sum, count) => sum + count, 0);
};
