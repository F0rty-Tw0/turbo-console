import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import { WRAPPER_ID_PREFIX } from '../../common/graph.const.ts';
import { COLUMN_LEAVES_STUB, EDGE_A_C_STUB, LEAF_A_STUB, LEAF_B_STUB, LEAF_C_STUB } from './clear-lines.stub.ts';

const EDGE_A_GONE: ElkEdge = { id: 'a->gone', sources: ['a'], targets: ['gone'] };

/** The edge b→c, in the packed fixture's second wrapper. */
export const EDGE_B_C_STUB: ElkEdge = { id: 'b->c', sources: ['b'], targets: ['c'] };

/** The column fixture plus an edge to a leaf with no box. */
export const COLUMN_GONE_GRAPH_STUB: ElkNode = { id: 'root', children: COLUMN_LEAVES_STUB, edges: [EDGE_A_C_STUB, EDGE_A_GONE] };

const FOLDER: ElkNode = { id: 'packages', children: [LEAF_A_STUB, LEAF_B_STUB] };

const FIRST_WRAPPER: ElkNode = { id: `${WRAPPER_ID_PREFIX}0`, children: [FOLDER], edges: [EDGE_A_C_STUB] };

const SECOND_WRAPPER: ElkNode = { id: `${WRAPPER_ID_PREFIX}1`, children: [LEAF_C_STUB], edges: [EDGE_B_C_STUB] };

/** A packed input: wrapper 0 holds folder `packages` (a, b) and a→c, wrapper 1 holds c and b→c; the root edges are empty. */
export const PACKED_GRAPH_STUB: ElkNode = { id: 'root', children: [FIRST_WRAPPER, SECOND_WRAPPER], edges: [] };
