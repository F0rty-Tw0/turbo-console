import type { GraphEdge } from '../../../src/bridge/common/graph-state.type.ts';
import type { GraphViewState } from '../../../src/bridge/common/graph-view-state.type.ts';
import { edgeIdOf } from '../../../src/graph/utils/edge-id.util.ts';
import { U0_EDGES_STUB, U0_LIBS_UI_STUB, U0_STATE_STUB } from '../stubs/graph-u0.stub.ts';
import { groupedSavedState } from './graph-saved-state.spec.util.ts';

export const LIBS_UI = 'libs/ui';

/** The ids of the U0 edges with an end in one of `names`, read from the stub's edge list, not from the page. */
const edgeIdsWithAnEndIn = (names: string[]): string[] => {
  const hasEndIn = (edge: GraphEdge): boolean => names.includes(edge.source) || names.includes(edge.target);

  return U0_EDGES_STUB.filter(hasEndIn).map(edgeIdOf);
};

export const LIBS_UI_EDGE_IDS: string[] = edgeIdsWithAnEndIn(U0_LIBS_UI_STUB);

export const GROUPED_SAVED: GraphViewState = groupedSavedState(U0_STATE_STUB.hash);
