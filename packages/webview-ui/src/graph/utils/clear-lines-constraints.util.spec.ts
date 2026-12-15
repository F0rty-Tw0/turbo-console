import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import { constraintsOf } from './clear-lines-constraints.util.ts';
import { leafLayoutOf } from './line-crossings.util.ts';
import { lineSidesOf } from './line-sides.util.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';

type Placed = {
  readonly graph: ElkNode;
  readonly positions: Positions;
};

const leafOf = (id: string): ElkNode => {
  const leaf: ElkNode = { id, width: 100, height: 40 };

  return leaf;
};

const idsOf = (prefix: string, count: number): string[] => Array.from({ length: count }, (_, index): string => `${prefix}${index}`);

/** `count` leaves side by side in one row, a row gap apart, two level edges between them. */
const longRowOf = (count: number): Placed => {
  const ids = idsOf('n', count);
  const placeOf = (id: string, index: number): [string, Position] => {
    const centre: Position = { x: 120 * index, y: 0 };

    return [id, centre];
  };
  const first: ElkEdge = { id: 'e0', sources: ['n0'], targets: ['n1'] };
  const second: ElkEdge = { id: 'e1', sources: ['n2'], targets: ['n3'] };
  const children = ids.map(leafOf);
  const graph: ElkNode = { id: 'root', children, edges: [first, second] };
  const positions: Positions = Object.fromEntries(ids.map(placeOf));
  const placed: Placed = { graph, positions };

  return placed;
};

/** Two folders of `count` stacked leaves each, side by side, and one edge a→c through the left folder's second leaf. */
const twoTallFoldersOf = (count: number): Placed => {
  const leftIds = idsOf('l', count);
  const rightIds = idsOf('r', count);
  const placeAt = (x: number): ((id: string, index: number) => [string, Position]) => {
    const placeOf = (id: string, index: number): [string, Position] => {
      const centre: Position = { x, y: 100 * index };

      return [id, centre];
    };

    return placeOf;
  };
  const leftLeaves = leftIds.map(leafOf);
  const rightLeaves = rightIds.map(leafOf);
  const left: ElkNode = { id: 'left', children: leftLeaves };
  const right: ElkNode = { id: 'right', children: rightLeaves };
  const edge: ElkEdge = { id: 'l0->l2', sources: ['l0'], targets: ['l2'] };
  const graph: ElkNode = { id: 'root', children: [left, right], edges: [edge] };
  const leftEntries = leftIds.map(placeAt(0));
  const rightEntries = rightIds.map(placeAt(300));
  const positions: Positions = Object.fromEntries([...leftEntries, ...rightEntries]);
  const placed: Placed = { graph, positions };

  return placed;
};

describe('FEATURE: clear-lines constraints', () => {
  describe('GIVEN 2,000 leaves in one row and two level edges', () => {
    it('WHEN the constraints are built THEN each leaf is ordered against its right neighbour only', () => {
      const { graph, positions } = longRowOf(2000);
      const layout = leafLayoutOf(graph, positions);

      const constraints = constraintsOf(layout, lineSidesOf(layout));

      expect(constraints?.bounds.length).toBe(1999);
    });
  });

  describe('GIVEN two side-by-side folders of 150 stacked leaves, 22,500 member pairs', () => {
    it('WHEN the constraints are built THEN none come back, past the constraint cap', () => {
      const { graph, positions } = twoTallFoldersOf(150);
      const layout = leafLayoutOf(graph, positions);

      const constraints = constraintsOf(layout, lineSidesOf(layout));

      expect(constraints).toBeUndefined();
    });
  });

  describe('GIVEN two side-by-side folders of 3 stacked leaves', () => {
    it('WHEN the constraints are built THEN they hold 3 row, 9 folder and 8 line-slot constraints (l1, r0, r1, r2 lie in the y-range of the line)', () => {
      const { graph, positions } = twoTallFoldersOf(3);
      const layout = leafLayoutOf(graph, positions);

      const constraints = constraintsOf(layout, lineSidesOf(layout));

      expect(constraints?.bounds.length).toBe(3 + 9 + 2 * 4);
    });
  });
});
