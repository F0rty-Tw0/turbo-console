import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import type { LayoutGrouping } from '../../bridge/common/graph-message.type.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { GraphLayoutsDeps } from '../common/graph-layouts.type.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import { clearLinesOf } from '../utils/clear-lines.util.ts';
import { layoutGraphOf } from '../utils/elk-graph.util.ts';
import { withoutRoutes } from '../utils/elk-routes.util.ts';
import { leafEdgesOf } from '../utils/line-crossings.util.ts';

/** The ids of the edges of `graph` with an end whose centre differs between `before` and `after`. */
const movedEdgeIdsOf = (graph: ElkNode, before: Positions, after: Positions): string[] => {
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

/** An ELK `result` with its boxes slid along x off every straight line through them, less the routes of the edges they moved; a fallback as it is. */
const clearedOf = (graph: ElkNode, result: LayoutResult): LayoutResult => {
  if (result.engine !== 'elk') return result;

  const positions = clearLinesOf(graph, result.positions);
  const movedIds = movedEdgeIdsOf(graph, result.positions, positions);
  const routes = withoutRoutes(result.routes, movedIds);
  const cleared: LayoutResult = { ...result, positions, routes };

  return cleared;
};

/**
 * The layout runs of the drawn hash and the mode of the latest one in flight. A run carries a ticket, so a run dropped
 * by the runner's latest-wins never clears the mode of the run that replaced it.
 */
export class GraphLayoutRuns {
  private readonly deps: GraphLayoutsDeps;
  private running: LayoutGrouping | null = null;
  private ticket = 0;

  public constructor(deps: GraphLayoutsDeps) {
    this.deps = deps;
  }

  /** The latest run is of `mode` and still in flight. */
  public isRunning(mode: LayoutGrouping): boolean {
    return this.running === mode;
  }

  /** Forgets the run in flight, so a new hash's switch starts its own run instead of waiting on the old hash's. */
  public forget(): void {
    this.running = null;
  }

  /**
   * Lays the drawn graph out in `mode`, `isForced` as the runner takes it, and clears an ELK layout's straight lines of
   * boxes; `null` when nothing is drawn or a newer run dropped this one.
   */
  public async run(mode: LayoutGrouping, isForced = false): Promise<LayoutResult | null> {
    const drawn = this.deps.drawn();

    if (drawn === null) return null;

    const graph = layoutGraphOf(drawn, mode, this.deps.sizeOf);

    this.ticket += 1;

    const ticket = this.ticket;

    this.running = mode;

    const result = await this.deps.runner.run(drawn.hash, graph, isForced);

    if (ticket === this.ticket) this.running = null;

    if (result === null) return null;

    return clearedOf(graph, result);
  }
}
