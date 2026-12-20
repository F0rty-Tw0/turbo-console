import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { ConstraintList, LeafConstraints } from '../common/clear-lines.type.ts';
import { COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB } from '../test/stubs/clear-lines.stub.ts';
import { idsOf, leafOf } from '../test/utils/clear-lines-graph.spec.util.ts';
import { addLineSlots, constraintsOf, packedOf } from './clear-lines-constraints.util.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { lineSidesOf } from './line-sides.util.ts';

type Placed = {
  readonly graph: ElkNode;
  readonly positions: Positions;
};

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

/** A list that already holds `count` rows without terms. */
const filledListOf = (count: number): ConstraintList => {
  const starts = Array.from({ length: count }, (): number => 0);
  const bounds = Array.from({ length: count }, (): number => 0);
  const list: ConstraintList = { starts, leaves: [], coefficients: [], bounds };

  return list;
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

  describe('GIVEN a list that already holds 20,001 rows', () => {
    const layout = leafLayoutOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB);
    const sides = lineSidesOf(layout);

    it('WHEN line slots are added without a row cap THEN the build goes through', () => {
      const isBuilt = addLineSlots(filledListOf(20_001), layout, sides, Infinity);

      expect(isBuilt).toBe(true);
    });

    it('WHEN line slots are added with a cap of 20,000 rows THEN the build stops', () => {
      const isBuilt = addLineSlots(filledListOf(20_001), layout, sides, 20_000);

      expect(isBuilt).toBe(false);
    });
  });

  describe('GIVEN a list of the rows x1 − x0 ≥ 10 and 2·x0 − x1 + 0.5·x2 ≥ −5', () => {
    it('WHEN it is packed THEN starts, leaves, coefficients, bounds and norms hold both rows', () => {
      const list: ConstraintList = { starts: [0, 2], leaves: [1, 0, 0, 1, 2], coefficients: [1, -1, 2, -1, 0.5], bounds: [10, -5] };
      const expected: LeafConstraints = {
        starts: Int32Array.from([0, 2, 5]),
        leaves: Int32Array.from([1, 0, 0, 1, 2]),
        coefficients: Float64Array.from([1, -1, 2, -1, 0.5]),
        bounds: Float64Array.from([10, -5]),
        norms: Float64Array.from([2, 5.25])
      };

      const packed = packedOf(list);

      expect(packed).toStrictEqual(expected);
    });
  });
});
