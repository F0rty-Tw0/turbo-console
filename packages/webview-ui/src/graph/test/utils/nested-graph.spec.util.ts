import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { Position } from '../../../bridge/common/graph-state.type.ts';

const CARD_WIDTH = 60;

const CARD_HEIGHT = 42;

/** A 60 × 42 px card. */
export const cardOf = (id: string): ElkNode => {
  const card: ElkNode = { id, width: CARD_WIDTH, height: CARD_HEIGHT };

  return card;
};

/** A compound over `children`: a folder, a wrapper or the root, by its id. */
export const compoundOf = (id: string, children: ElkNode[]): ElkNode => {
  const compound: ElkNode = { id, children };

  return compound;
};

/** A card centre. */
export const placeOf = (x: number, y: number): Position => {
  const centre: Position = { x, y };

  return centre;
};
