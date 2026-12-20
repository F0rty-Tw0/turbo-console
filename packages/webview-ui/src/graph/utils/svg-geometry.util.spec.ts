import { describe, expect, it } from 'vitest';

import type { Matrix } from '../common/svg-context.type.ts';
import { composed, decimalsOf, sweepOf, transformed, untransformed } from './svg-geometry.util.ts';

const FULL_TURN = Math.PI * 2;

const QUARTER_TURN = Math.PI / 2;

const MOVED: Matrix = [1, 0, 0, 1, 10, 20];

const STRETCHED: Matrix = [2, 0, 0, 4, 0, 0];

const TURNED: Matrix = [0, 1, -1, 0, 0, 0];

describe('FEATURE: svg-geometry', () => {
  describe('GIVEN a number', () => {
    it.each([
      ['has many decimals', 1.23456, '1.23'],
      ['rounds to minus zero', -0.001, '0']
    ])('WHEN it %s THEN it is written with at most 2 decimals and no minus on zero', (_name, value, text) => {
      expect(decimalsOf(value)).toBe(text);
    });
  });

  describe('GIVEN a move and a stretch', () => {
    const matrix = composed(MOVED, STRETCHED);

    it('WHEN they are composed THEN a point is stretched first and moved after', () => {
      expect(transformed(matrix, { x: 3, y: 5 })).toStrictEqual({ x: 16, y: 40 });
    });

    it('WHEN a transformed point is brought back THEN it is the first one', () => {
      expect(untransformed(matrix, { x: 16, y: 40 })).toStrictEqual({ x: 3, y: 5 });
    });
  });

  describe('GIVEN a move and a quarter turn', () => {
    const matrix = composed(MOVED, TURNED);

    it('WHEN a transformed point is brought back THEN it is the first one', () => {
      expect(transformed(matrix, { x: 3, y: 5 })).toStrictEqual({ x: 5, y: 23 });
      expect(untransformed(matrix, { x: 5, y: 23 })).toStrictEqual({ x: 3, y: 5 });
    });
  });

  describe('GIVEN the two angles of an arc', () => {
    it.each([
      ['a quarter', [0, QUARTER_TURN], QUARTER_TURN],
      ['a full turn', [0, FULL_TURN], FULL_TURN],
      ['more than a full turn', [0, FULL_TURN * 2], FULL_TURN],
      ['an end before the start', [Math.PI, 0], Math.PI]
    ] as const)('WHEN it is %s THEN the sweep is what a canvas draws', (_name, [start, end], sweep) => {
      expect(sweepOf(start, end, false)).toBeCloseTo(sweep, 10);
    });

    it.each([
      ['a quarter', [0, QUARTER_TURN], -QUARTER_TURN * 3],
      ['a full turn', [FULL_TURN, 0], -FULL_TURN]
    ] as const)('WHEN it is %s the other way round THEN the sweep is negative', (_name, [start, end], sweep) => {
      expect(sweepOf(start, end, true)).toBeCloseTo(sweep, 10);
    });
  });
});
