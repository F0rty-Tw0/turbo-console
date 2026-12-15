import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import type { Position, Positions } from '../../../bridge/common/graph-state.type.ts';
import type { Cleared } from '../common/clear-lines.type.ts';
import { COLUMN_LEAVES_STUB, COLUMN_POSITIONS_STUB, EDGE_A_C_STUB } from '../stubs/clear-lines.stub.ts';

const LEAF_WIDTH = 100;

const LEAF_HEIGHT = 40;

/** `count` ids, `prefix` then 0, 1, 2, … */
export const idsOf = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, index): string => `${prefix}${index}`);

/** A 100 × 40 px leaf. */
export const leafOf = (id: string): ElkNode => {
  const leaf: ElkNode = { id, width: LEAF_WIDTH, height: LEAF_HEIGHT };

  return leaf;
};

/** The crossed column a, b, c plus a far column of `leafCount` leaves joined by `edgeCount` short edges that cross nothing. */
export const pastCapOf = (leafCount: number, edgeCount: number): Cleared => {
  const ids = idsOf('n', leafCount);
  const edgeOf = (index: number): ElkEdge => {
    const edge: ElkEdge = { id: `e${index}`, sources: [`n${index}`], targets: [`n${index + 1}`] };

    return edge;
  };
  const placeOf = (id: string, index: number): [string, Position] => {
    const centre: Position = { x: 1000, y: 1000 + index * 100 };

    return [id, centre];
  };
  const chainEdges = Array.from({ length: edgeCount }, (_, index): ElkEdge => edgeOf(index));
  const chainLeaves = ids.map(leafOf);
  const graph: ElkNode = { id: 'root', children: [...COLUMN_LEAVES_STUB, ...chainLeaves], edges: [EDGE_A_C_STUB, ...chainEdges] };
  const chain: Positions = Object.fromEntries(ids.map(placeOf));
  const input: Positions = { ...COLUMN_POSITIONS_STUB, ...chain };
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};

/** A top leaf linked to each of `count` bottom leaves, a middle row in the way, each line through a middle box. */
export const fanOf = (count: number): Cleared => {
  const indices = Array.from({ length: count }, (_, index): number => index);
  const edgeOf = (index: number): ElkEdge => {
    const edge: ElkEdge = { id: `e${index}`, sources: ['t'], targets: [`b${index}`] };

    return edge;
  };
  const rowOf = (index: number): [string, Position][] => {
    const middle: Position = { x: 60 + 120 * index, y: 150 };
    const bottom: Position = { x: 60 + 120 * index, y: 300 };

    return [
      [`m${index}`, middle],
      [`b${index}`, bottom]
    ];
  };
  const top: Position = { x: 60 + 60 * (count - 1), y: 0 };
  const entries = indices.flatMap(rowOf);
  const ids = entries.map(([id]) => id);
  const allIds = ['t', ...ids];
  const children = allIds.map(leafOf);
  const edges = indices.map(edgeOf);
  const graph: ElkNode = { id: 'root', children, edges };
  const rest: Positions = Object.fromEntries(entries);
  const input: Positions = { t: top, ...rest };
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};

/** A top leaf linked to each of `count` leaves stacked below it, all 450 px wide in one column: clearing every line needs more than twice the width. */
export const wideColumnOf = (count: number): Cleared => {
  const belowIds = idsOf('b', count);
  const ids = ['t', ...belowIds];
  const wideOf = (id: string): ElkNode => {
    const leaf: ElkNode = { id, width: 450, height: LEAF_HEIGHT };

    return leaf;
  };
  const placeOf = (id: string, index: number): [string, Position] => {
    const centre: Position = { x: 50, y: 20 + 80 * index };

    return [id, centre];
  };
  const edgeOf = (id: string): ElkEdge => {
    const edge: ElkEdge = { id: `t->${id}`, sources: ['t'], targets: [id] };

    return edge;
  };
  const children = ids.map(wideOf);
  const edges = belowIds.map(edgeOf);
  const graph: ElkNode = { id: 'root', children, edges };
  const input: Positions = Object.fromEntries(ids.map(placeOf));
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};
