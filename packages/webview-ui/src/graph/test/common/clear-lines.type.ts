import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { Positions } from '../../../bridge/common/graph-state.type.ts';

/** A graph, the positions the clear-lines pass got and the positions it gave back. */
export type Cleared = {
  readonly graph: ElkNode;
  readonly input: Positions;
  readonly result: Positions;
};
