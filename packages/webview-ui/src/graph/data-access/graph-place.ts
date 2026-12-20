import type { Core, NodeCollection, NodeSingular } from 'cytoscape';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { packageNodes } from './graph-boxes.ts';

const ORIGIN: Position = { x: 0, y: 0 };

/**
 * A copy of the position of `name`, since Cytoscape keeps the object it is added with and moves it in place; own entries
 * only, so a package named `constructor` or `toString` never resolves to an inherited member.
 */
export const positionOf = (positions: Positions, name: string): Position => {
  const placed = Object.hasOwn(positions, name) ? positions[name] : undefined;
  const { x, y } = placed ?? ORIGIN;
  const position: Position = { x, y };

  return position;
};

const centreEntryOf = (node: NodeSingular): [string, Position] => {
  const { x, y } = node.position();
  const centre: Position = { x, y };

  return [node.id(), centre];
};

/** The model centre of each of `nodes`, by id; an own key even for `__proto__`. */
export const centresOf = (nodes: NodeCollection): Positions => {
  const entries = nodes.map(centreEntryOf);

  return Object.fromEntries(entries);
};

/** Moves `nodes` to `positions` in one batch; a node with none goes to the origin. */
export const moveNodes = (nodes: NodeCollection, positions: Positions): void => {
  const placeNode = (node: NodeSingular): Position => positionOf(positions, node.id());

  nodes.positions(placeNode);
};

/** Moves the packages to `placed`; a folder box has no position of its own. */
export const placeNodes = (cy: Core, placed: Positions): void => moveNodes(packageNodes(cy), placed);
