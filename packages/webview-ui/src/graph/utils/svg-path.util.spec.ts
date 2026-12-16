import { beforeEach, describe, expect, it } from 'vitest';

import { IDENTITY_MATRIX, SvgPath, sweepOf } from './svg-path.util.ts';
import type { Matrix } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';

/** Twice as large, then moved by 10 and 20. */
const DOUBLED_AND_MOVED: Matrix = [2, 0, 0, 2, 10, 20];

const ORIGIN: Point = { x: 0, y: 0 };

const CORNER: Point = { x: 10, y: 0 };

const BELOW: Point = { x: 10, y: 10 };

const ABOVE: Point = { x: 10, y: -10 };

const AHEAD: Point = { x: 20, y: 0 };

const FULL_TURN = Math.PI * 2;

const QUARTER_TURN = Math.PI / 2;

/** The x and y of every point of the path data, in order. */
const pointsOf = (data: string): Point[] => {
  const pairs = data.matchAll(/(-?[\d.]+) (-?[\d.]+)/gu);
  const pointOf = ([, x, y]: RegExpExecArray): Point => {
    const point = { x: Number(x), y: Number(y) };

    return point;
  };

  return Array.from(pairs, pointOf);
};

const lastPointOf = (data: string): Point | undefined => pointsOf(data).at(-1);

/** How often each drawing command comes in the path data. */
const commandsOf = (data: string): string => data.replaceAll(/[^A-Z]/gu, '');

describe('FEATURE: svg-path', () => {
  let path: SvgPath;

  beforeEach(() => {
    path = new SvgPath();
  });

  describe('GIVEN a path at the origin with a corner of radius 4 ahead', () => {
    beforeEach(() => {
      path.moveTo(IDENTITY_MATRIX, ORIGIN);
    });

    it('WHEN arcTo turns right THEN it goes straight to the tangent point and curves to the other one', () => {
      path.arcTo(IDENTITY_MATRIX, { corner: CORNER, to: BELOW, radius: 4 });

      expect(path.data()).toBe('M0 0L6 0C8.21 0 10 1.79 10 4');
    });

    it('WHEN arcTo turns left THEN the curve bends the other way', () => {
      path.arcTo(IDENTITY_MATRIX, { corner: CORNER, to: ABOVE, radius: 4 });

      expect(path.data()).toBe('M0 0L6 0C8.21 0 10 -1.79 10 -4');
    });

    it('WHEN arcTo runs under a scale and a move THEN the same corner is drawn there', () => {
      const moved = new SvgPath();

      moved.moveTo(DOUBLED_AND_MOVED, ORIGIN);
      moved.arcTo(DOUBLED_AND_MOVED, { corner: CORNER, to: BELOW, radius: 4 });

      expect(moved.data()).toBe('M10 20L22 20C26.42 20 30 23.58 30 28');
    });

    it.each([
      ['with radius 0', { corner: CORNER, to: BELOW, radius: 0 }],
      ['on a straight line', { corner: CORNER, to: AHEAD, radius: 4 }],
      ['whose corner is its end', { corner: CORNER, to: CORNER, radius: 4 }]
    ])('WHEN arcTo is called %s THEN it is a line to the corner', (_name, arc) => {
      path.arcTo(IDENTITY_MATRIX, arc);

      expect(path.data()).toBe('M0 0L10 0');
    });
  });

  describe('GIVEN an empty path', () => {
    it('WHEN arc draws a full circle THEN four curves come back to the start', () => {
      const radii = { x: 5, y: 5 };

      path.ellipse(IDENTITY_MATRIX, { centre: BELOW, radii, rotation: 0, start: 0, sweep: FULL_TURN });

      const data = path.data();
      const onCircle = pointsOf(data).filter((_point, index) => index % 3 === 0);

      expect(commandsOf(data)).toBe('MCCCC');
      expect(onCircle).toStrictEqual([
        { x: 15, y: 10 },
        { x: 10, y: 15 },
        { x: 5, y: 10 },
        { x: 10, y: 5 },
        { x: 15, y: 10 }
      ]);
    });

    it('WHEN an ellipse is turned a quarter THEN its radii swap', () => {
      const radii = { x: 8, y: 2 };

      path.ellipse(IDENTITY_MATRIX, { centre: ORIGIN, radii, rotation: QUARTER_TURN, start: 0, sweep: QUARTER_TURN });

      expect(pointsOf(path.data()).at(0)).toStrictEqual({ x: 0, y: 8 });
      expect(lastPointOf(path.data())).toStrictEqual({ x: -2, y: 0 });
    });

    it('WHEN a line is the first call THEN it only sets the start', () => {
      path.lineTo(IDENTITY_MATRIX, CORNER);

      expect(path.data()).toBe('M10 0');
    });

    it('WHEN it is closed THEN it stays empty', () => {
      path.closePath();

      expect(path.data()).toBe('');
    });
  });

  describe('GIVEN a closed triangle', () => {
    it('WHEN arcTo follows THEN it leaves from the start of the triangle', () => {
      path.moveTo(IDENTITY_MATRIX, ORIGIN);
      path.lineTo(IDENTITY_MATRIX, { x: 5, y: 5 });
      path.closePath();
      path.arcTo(IDENTITY_MATRIX, { corner: CORNER, to: BELOW, radius: 4 });

      expect(path.data()).toBe('M0 0L5 5ZL6 0C8.21 0 10 1.79 10 4');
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
