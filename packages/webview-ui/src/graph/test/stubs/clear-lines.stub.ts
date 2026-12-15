import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';

import type { Position, Positions } from '../../../bridge/common/graph-state.type.ts';

/** Leaf a, 100 × 40 px. */
export const LEAF_A_STUB: ElkNode = { id: 'a', width: 100, height: 40 };

/** Leaf b, 100 × 40 px. */
export const LEAF_B_STUB: ElkNode = { id: 'b', width: 100, height: 40 };

/** Leaf c, 100 × 40 px. */
export const LEAF_C_STUB: ElkNode = { id: 'c', width: 100, height: 40 };

const LEAF_D: ElkNode = { id: 'd', width: 100, height: 40 };

const LEAF_G: ElkNode = { id: 'g', width: 100, height: 40 };

const TOP: Position = { x: 50, y: 20 };

const MIDDLE: Position = { x: 50, y: 100 };

const BOTTOM: Position = { x: 50, y: 180 };

const MARGIN_CLEAR_B: Position = { x: 50 + 50 + 12 + 1, y: 100 };

const CLEAR_B: Position = { x: 200, y: 100 };

const ROW_B: Position = { x: 200, y: 20 };

const ROW_C: Position = { x: 350, y: 20 };

const LEFT_OF_LINE_B: Position = { x: 40, y: 100 };

const ROW_MATE_D: Position = { x: 40 - 100 - 20, y: 100 };

const RIGHT_OF_LINE_B: Position = { x: 60, y: 100 };

const FOLDER_MATE_G: Position = { x: 60 + 100 + 84, y: 100 };

const OFF_ROW_G: Position = { x: 60 + 100 + 84, y: 140 };

/** The ids of the column fixture's leaves, top to bottom. */
export const COLUMN_IDS_STUB: string[] = ['a', 'b', 'c'];

/** The column fixture's 100 × 40 px leaves a, b, c. */
export const COLUMN_LEAVES_STUB: ElkNode[] = [LEAF_A_STUB, LEAF_B_STUB, LEAF_C_STUB];

/** The column fixture's one edge, a→c, past b. */
export const EDGE_A_C_STUB: ElkEdge = { id: 'a->c', sources: ['a'], targets: ['c'] };

/** Leaves a, b, c and the edge a→c. */
export const COLUMN_GRAPH_STUB: ElkNode = { id: 'root', children: COLUMN_LEAVES_STUB, edges: [EDGE_A_C_STUB] };

/** a, b, c stacked 80 px apart at x 50: the line a→c runs through b. */
export const COLUMN_POSITIONS_STUB: Positions = { a: TOP, b: MIDDLE, c: BOTTOM };

/** The column with b gone: only a and c have a centre. */
export const COLUMN_ENDS_POSITIONS_STUB: Positions = { a: TOP, c: BOTTOM };

/** The column with b 1 px beyond the 12 px margin right of the line. */
export const MARGIN_CLEAR_POSITIONS_STUB: Positions = { a: TOP, b: MARGIN_CLEAR_B, c: BOTTOM };

/** The column with b 150 px right of the line. */
export const CLEAR_POSITIONS_STUB: Positions = { a: TOP, b: CLEAR_B, c: BOTTOM };

/** a, b, c side by side in one row at y 20. */
export const ROW_POSITIONS_STUB: Positions = { a: TOP, b: ROW_B, c: ROW_C };

/** The column plus d, which shares b's row. */
export const ROW_MATE_GRAPH_STUB: ElkNode = {
  id: 'root',
  children: [LEAF_A_STUB, LEAF_B_STUB, LEAF_C_STUB, LEAF_D],
  edges: [EDGE_A_C_STUB]
};

/** b 10 px left of the line, d a row gap left of b. */
export const ROW_MATE_POSITIONS_STUB: Positions = { a: TOP, b: LEFT_OF_LINE_B, c: BOTTOM, d: ROW_MATE_D };

const LEFT_FOLDER: ElkNode = { id: 'left', children: COLUMN_LEAVES_STUB };

const RIGHT_FOLDER: ElkNode = { id: 'right', children: [LEAF_G] };

/** Folder left holds the column, folder right holds the single leaf g. */
export const FOLDERS_GRAPH_STUB: ElkNode = { id: 'root', children: [LEFT_FOLDER, RIGHT_FOLDER], edges: [EDGE_A_C_STUB] };

/** b 10 px right of the line, g beside b one folder gap to the right. */
export const FOLDERS_POSITIONS_STUB: Positions = { a: TOP, b: RIGHT_OF_LINE_B, c: BOTTOM, g: FOLDER_MATE_G };

/** As `FOLDERS_POSITIONS_STUB`, with g 40 px lower: in no row of the left folder. */
export const OFF_ROW_FOLDERS_POSITIONS_STUB: Positions = { ...FOLDERS_POSITIONS_STUB, g: OFF_ROW_G };
