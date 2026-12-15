import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import { leafEdgesOf } from './line-crossings.util.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';

/** The ids of the edges of `graph` with an end whose centre differs between `before` and `after`. */
export const movedEdgeIdsOf = (graph: ElkNode, before: Positions, after: Positions): string[] => {
  const hasMoved = (id: string): boolean => {
    const was = before[id];
    const is = after[id];

    return was?.x !== is?.x || was?.y !== is?.y;
  };
  const isMoved = (edge: ElkEdge): boolean => {
    const ends = edge.sources.concat(edge.targets);

    return ends.some(hasMoved);
  };
  const moved = leafEdgesOf(graph).filter(isMoved);

  return moved.map((edge): string => edge.id);
};
