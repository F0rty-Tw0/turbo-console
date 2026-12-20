import { describe, expect, it } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB, ROW_POSITIONS_STUB } from '../test/stubs/clear-lines.stub.ts';
import { fanOf } from '../test/utils/clear-lines-graph.spec.util.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { fanSidesOf, lineSidesOf } from './line-sides.util.ts';

/** Leaf index of m1 in `fanOf(4)`: t, m0, b0, m1. */
const FAN_MIDDLE = 3;

/** The link indices of `fanOf(4)`. */
const FAN_LINKS = [0, 1, 2, 3];

const RIGHT_OF_LINE_B: Position = { x: 60, y: 100 };

const BELOW_C_B: Position = { x: 50, y: 400 };

describe('FEATURE: the side of each box a straight line keeps', () => {
  describe('GIVEN three leaves in a column a, b, c and an edge a→c', () => {
    it('WHEN the sides are read with the line through b centre THEN a and c, its ends, get none and b gets the right side', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      const sides = lineSidesOf(layout);

      expect([...sides]).toStrictEqual([0, 1, 0]);
    });

    it('WHEN the sides are read with b 10 px right of the line THEN b gets the left side', () => {
      const positions: Positions = { ...COLUMN_POSITIONS_STUB, b: RIGHT_OF_LINE_B };
      const layout = leafLayoutOf(COLUMN_GRAPH_STUB, positions);

      const sides = lineSidesOf(layout);

      expect([...sides]).toStrictEqual([0, -1, 0]);
    });

    it('WHEN the sides are read with b below c, out of the line y-range THEN b gets none', () => {
      const positions: Positions = { ...COLUMN_POSITIONS_STUB, b: BELOW_C_B };
      const layout = leafLayoutOf(COLUMN_GRAPH_STUB, positions);

      const sides = lineSidesOf(layout);

      expect([...sides]).toStrictEqual([0, 0, 0]);
    });

    it('WHEN the fans around b are read THEN its one line is no split fan and the same sides come back', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB);
      const sides = lineSidesOf(layout);

      const fanned = fanSidesOf(layout, sides, [1]);

      expect(fanned).toBe(sides);
    });
  });

  describe('GIVEN a, b, c side by side in a row and the level edge a→c', () => {
    it('WHEN the sides are read THEN no leaf gets one', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH_STUB, ROW_POSITIONS_STUB);

      const sides = lineSidesOf(layout);

      expect([...sides]).toStrictEqual([0, 0, 0]);
    });
  });

  describe('GIVEN a fan of 4 lines from one top leaf split around middle box m1, one line left of it and three right', () => {
    it('WHEN the sides are read THEN the lines past m1 split, left then right', () => {
      const { graph, input } = fanOf(4);
      const layout = leafLayoutOf(graph, input);
      const count = layout.ids.length;

      const sides = lineSidesOf(layout);
      const atMiddle = FAN_LINKS.map((link) => sides[link * count + FAN_MIDDLE]);

      expect(atMiddle).toStrictEqual([-1, 1, 1, 1]);
    });

    it('WHEN the fans around m1 are read THEN every line keeps its right side, the shorter move of m1', () => {
      const { graph, input } = fanOf(4);
      const layout = leafLayoutOf(graph, input);
      const count = layout.ids.length;
      const sides = lineSidesOf(layout);

      const fanned = fanSidesOf(layout, sides, [FAN_MIDDLE]);
      const atMiddle = FAN_LINKS.map((link) => fanned[link * count + FAN_MIDDLE]);

      expect(atMiddle).toStrictEqual([1, 1, 1, 1]);
    });
  });
});
