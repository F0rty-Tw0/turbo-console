import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import { edgesUnder, hits, sumOf } from './layout-geometry.spec.util.ts';
import type { LayoutGrouping } from '../../../bridge/common/graph-message.type.ts';
import type { GraphReady, Positions } from '../../../bridge/common/graph-state.type.ts';
import type { NodeSize } from '../../common/node-size.type.ts';
import { drawnGraphOf } from '../../utils/drawn-graph.util.ts';
import { layoutGraphOf } from '../../utils/elk-graph.util.ts';
import type { Rect, Segment } from '../common/layout-quality.type.ts';
import { TASK_STATE_STUB } from '../stubs/graph-task.stub.ts';
import { REPO_EDGES_STUB, REPO_PACKAGES_STUB, REPO_SIZES_STUB } from '../stubs/repo-graph.stub.ts';

/** A placed leaf: its id and its box in root coordinates. */
type LeafBox = {
  readonly id: string;
  readonly rect: Rect;
};

const leavesUnder = (node: ElkNode): ElkNode[] => {
  const leavesOf = (child: ElkNode): ElkNode[] => {
    const grandchildren = child.children ?? [];

    if (grandchildren.length === 0) return [child];

    return leavesUnder(child);
  };
  const children = node.children ?? [];

  return children.flatMap(leavesOf);
};

/** The box of every leaf of `graph` that has a centre in `positions`: its size from `graph`, centred there. */
const leafBoxesOf = (graph: ElkNode, positions: Positions): LeafBox[] => {
  const boxOf = (leaf: ElkNode): LeafBox[] => {
    const centre = positions[leaf.id];

    if (centre === undefined) return [];

    const { width = 0, height = 0 } = leaf;
    const rect: Rect = { x1: centre.x - width / 2, y1: centre.y - height / 2, x2: centre.x + width / 2, y2: centre.y + height / 2 };
    const box: LeafBox = { id: leaf.id, rect };

    return [box];
  };

  return leavesUnder(graph).flatMap(boxOf);
};

/** The straight segment between an edge's two leaf centres; none when either end has no centre. */
const segmentsOf = (edge: ElkEdge, positions: Positions): Segment[] => {
  const [sourceId = ''] = edge.sources;
  const [targetId = ''] = edge.targets;
  const source = positions[sourceId];
  const target = positions[targetId];

  if (source === undefined || target === undefined) return [];

  const segment: Segment = [source, target];

  return [segment];
};

/**
 * How many (edge, leaf) pairs have the edge's straight centre-to-centre line through the leaf's box shrunk by `inset`;
 * the edge's own two ends never count. Edges come from every depth, so packed wrapper compounds are read too.
 */
export const straightCrossingsOf = (graph: ElkNode, positions: Positions, inset: number): number => {
  const boxes = leafBoxesOf(graph, positions);
  const crossingsOf = (edge: ElkEdge): number => {
    const ends = new Set(edge.sources.concat(edge.targets));
    const segments = segmentsOf(edge, positions);
    const isCrossed = (box: LeafBox): boolean => !ends.has(box.id) && segments.some((segment) => hits(segment, box.rect, inset));

    return boxes.filter(isCrossed).length;
  };
  const counts = edgesUnder(graph).map(crossingsOf);

  return counts.reduce(sumOf, 0);
};

/** The x-extent of the leaf boxes: max(x + w/2) − min(x − w/2); 0 for none. */
export const leafWidthOf = (graph: ElkNode, positions: Positions): number => {
  const rects = leafBoxesOf(graph, positions).map((box) => box.rect);

  if (rects.length === 0) return 0;

  const rights = rects.map((rect) => rect.x2);
  const lefts = rects.map((rect) => rect.x1);

  return Math.max(...rights) - Math.min(...lefts);
};

/** The repo fixture's ELK input as the production package builder makes it, sized from `REPO_SIZES_STUB`. */
export const repoInputOf = (mode: LayoutGrouping): ElkNode => {
  const state: GraphReady = { ...TASK_STATE_STUB, packages: REPO_PACKAGES_STUB, edges: REPO_EDGES_STUB, tasks: [] };
  const drawn = drawnGraphOf(state);
  const sizeOf = (name: string): NodeSize => {
    const size = REPO_SIZES_STUB[name];

    if (size === undefined) throw new Error(`repo stub: no size for ${name}`);

    return size;
  };

  return layoutGraphOf(drawn, mode, sizeOf);
};
