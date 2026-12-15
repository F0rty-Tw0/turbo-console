import type { Bridge } from '../../bridge/common/bridge.type.ts';
import type { GraphPositionsMessage, LayoutGrouping } from '../../bridge/common/graph-message.type.ts';
import type { DragSnapshots, GraphLayoutsDeps, LayoutNotice } from '../common/graph-layouts.type.ts';
import type { GraphDrag } from '../common/graph-page.type.ts';
import type { LayoutEngine } from '../common/graph-probe.type.ts';
import { clearLinesOf } from '../utils/clear-lines.util.ts';
import { layoutGraphOf } from '../utils/elk-graph.util.ts';
import { postableRoutesOf } from '../utils/elk-routes.util.ts';
import { fallbackNoticeOf } from '../utils/layout-plan.util.ts';
import { movedEdgeIdsOf } from '../utils/moved-edges.util.ts';

/** Posts dragged positions for the host cache, only for an ELK or cached layout; a fallback layout is never cached. */
const postDragged = (bridge: Bridge, engine: LayoutEngine | null, message: GraphPositionsMessage): void => {
  const isCacheable = engine === 'elk' || engine === 'cache';

  if (!isCacheable) return;

  bridge.post(message);
};

/**
 * Keeps a drag in the snapshot of `mode`, the mode on screen: its touched edges lose their routes, the rest keep theirs,
 * and the folder links are re-labelled on their moved lines. The post carries the routes left, less those the host would
 * drop for their bends.
 */
export const keepDrag = (deps: GraphLayoutsDeps, snapshots: DragSnapshots, mode: LayoutGrouping, drag: GraphDrag): void => {
  const drawn = deps.drawn();

  if (drawn === null) return;

  snapshots.drag(mode, drag.positions, drag.touched);

  const routes = snapshots.routesOf(mode);
  const postable = postableRoutesOf(routes);
  const message: GraphPositionsMessage = {
    type: 'positions',
    hash: drawn.hash,
    positions: drag.positions,
    routes: postable,
    grouping: mode
  };

  deps.view.relinkFolders();
  postDragged(deps.bridge, snapshots.engineOf(mode), message);
};

/**
 * Tidy lines: the clear-lines pass on the positions of `mode`, the mode on screen, drags and all, with no ELK run. A
 * change is placed without a fit and kept as a drag of the edges it moved; no change places and posts nothing.
 */
export const tidyLayout = (deps: GraphLayoutsDeps, snapshots: DragSnapshots, mode: LayoutGrouping): void => {
  const drawn = deps.drawn();
  const before = snapshots.positionsOf(mode);

  if (drawn === null || before === undefined) return;

  const graph = layoutGraphOf(drawn, mode, deps.sizeOf);
  const positions = clearLinesOf(graph, before, deps.now);

  if (positions === before) return;

  const touched = movedEdgeIdsOf(graph, before, positions);
  const drag: GraphDrag = { positions, touched };

  deps.view.setPositions(positions);
  keepDrag(deps, snapshots, mode, drag);
};

/** The notice line shows or hides and moves the canvas; Cytoscape keeps its old offset for a debounce unless told. */
export const showNotice = (deps: GraphLayoutsDeps, notice: LayoutNotice): void => {
  deps.screen.showNotice(notice);
  deps.view.resize();
};

/** The notice line of `mode`'s layout: the simplified-layout copy for a fallback, else none. */
export const noticeOf = (snapshots: DragSnapshots, mode: LayoutGrouping): LayoutNotice => {
  const fallbackCause = snapshots.fallbackCauseOf(mode);

  return fallbackNoticeOf(fallbackCause);
};
