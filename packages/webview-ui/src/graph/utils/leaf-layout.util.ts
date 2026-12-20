import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { CLEAR_WIDTH_FACTOR, CLEAR_WIDTH_FLOOR_PX } from '../common/clear-lines.const.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import { WRAPPER_ID_PREFIX } from '../common/graph.const.ts';
import { isElkLeaf } from './elk-flat-graph.util.ts';
import { valueAt } from './typed-array.util.ts';

type PlacedLeaf = {
  readonly leaf: ElkNode;
  readonly centre: Position;
  readonly folder: number;
};

type Link = [number, number];

type PositionEntry = [string, Position];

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

    const placed: PlacedLeaf = { leaf, centre, folder };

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
  const x = Float64Array.from(placed, (entry) => entry.centre.x);
  const y = Float64Array.from(placed, (entry) => entry.centre.y);
  const width = Float64Array.from(placed, (entry) => entry.leaf.width ?? 0);
  const height = Float64Array.from(placed, (entry) => entry.leaf.height ?? 0);
  const folder = Int32Array.from(placed, (entry) => entry.folder);
  const sources = Int32Array.from(links, (link) => link[0]);
  const targets = Int32Array.from(links, (link) => link[1]);
  const layout: LeafLayout = { ids, x, y, width, height, folder, folderIds, sources, targets };

  return layout;
};

/** How wide the leaf boxes spread with the leaf x's `xs`, in px. */
export const widthOf = (layout: LeafLayout, xs: Float64Array): number => {
  let left = Infinity;
  let right = -Infinity;

  xs.forEach((x, leaf) => {
    const halfWidth = valueAt(layout.width, leaf) / 2;

    left = Math.min(left, x - halfWidth);
    right = Math.max(right, x + halfWidth);
  });

  return right - left;
};

/** The widest a clear-lines pass may spread an input `width` px wide. */
export const widthCapOf = (width: number): number => Math.max(CLEAR_WIDTH_FACTOR * width, width + CLEAR_WIDTH_FLOOR_PX);

/** `positions` with every leaf of `layout` at its x of `xs`, its y kept. */
export const movedPositionsOf = (positions: Positions, layout: LeafLayout, xs: Float64Array): Positions => {
  const movedOf = (id: string, leaf: number): PositionEntry => {
    const centre: Position = { x: valueAt(xs, leaf), y: valueAt(layout.y, leaf) };

    return [id, centre];
  };
  const entries = layout.ids.map(movedOf);
  const moved = Object.fromEntries(entries);
  const placed: Positions = { ...positions, ...moved };

  return placed;
};
