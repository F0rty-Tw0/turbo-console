import type { EllipseArc, Matrix, RoundedCorner } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';

export const IDENTITY_MATRIX: Matrix = [1, 0, 0, 1, 0, 0];

const QUARTER_TURN = Math.PI / 2;

const FULL_TURN = Math.PI * 2;

/** Under this sine two directions count as one line, and this much over a quarter turn needs no further curve. */
const STRAIGHT_SINE = 1e-9;

/** A coordinate or length with at most 2 decimals. */
export const decimalsOf = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  const withoutMinusZero = rounded + 0;

  return String(withoutMinusZero);
};

/** The transform that applies `inner` first and `outer` after it, as a canvas adds a call to its transform. */
export const composed = (outer: Matrix, inner: Matrix): Matrix => {
  const [a, b, c, d, e, f] = outer;
  const [ia, ib, ic, id, ie, jf] = inner;
  const matrix: Matrix = [
    a * ia + c * ib,
    b * ia + d * ib,
    a * ic + c * id,
    b * ic + d * id,
    a * ie + c * jf + e,
    b * ie + d * jf + f
  ];

  return matrix;
};

export const transformed = ([a, b, c, d, e, f]: Matrix, { x, y }: Point): Point => {
  const point = { x: a * x + c * y + e, y: b * x + d * y + f };

  return point;
};

/** The point `transformed` brings to the given one. */
export const untransformed = ([a, b, c, d, e, f]: Matrix, { x, y }: Point): Point => {
  const determinant = a * d - b * c;
  const [dx, dy] = [x - e, y - f];
  const point = { x: (d * dx - c * dy) / determinant, y: (a * dy - b * dx) / determinant };

  return point;
};

/** How much longer `matrix` draws a length; the mean of both directions when they differ. */
export const lengthScaleOf = ([a, b, c, d]: Matrix): number => {
  const area = Math.abs(a * d - b * c);

  return Math.sqrt(area);
};

/** How far a canvas arc runs from `start` to `end`: at most one full turn, negative when it runs reversed. */
export const sweepOf = (start: number, end: number, isReversed: boolean): number => {
  const direction = isReversed ? -1 : 1;
  const distance = (end - start) * direction;

  if (distance >= FULL_TURN) return FULL_TURN * direction;

  const positive = ((distance % FULL_TURN) + FULL_TURN) % FULL_TURN;

  return positive * direction;
};

/** How many curves draw an arc of `sweep`, each a quarter turn or less. */
export const curveCountOf = (sweep: number): number => {
  const quarters = Math.abs(sweep) / QUARTER_TURN;

  return Math.ceil(quarters - STRAIGHT_SINE);
};

/** The unit vector from `from` to `to`; `null` when they are the same point. */
const directionOf = (from: Point, to: Point): Point | null => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);

  if (length === 0) return null;

  const direction = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };

  return direction;
};

/** The circle piece that rounds the corner seen from `from`; `null` when the corner is straight or has no radius. */
export const cornerArcOf = (from: Point, { corner, to, radius }: RoundedCorner): EllipseArc | null => {
  const back = directionOf(corner, from);
  const ahead = directionOf(corner, to);

  if (back === null || ahead === null || radius === 0) return null;

  const sine = back.x * ahead.y - back.y * ahead.x;
  const cosine = back.x * ahead.x + back.y * ahead.y;
  const bend = Math.abs(sine);

  if (bend < STRAIGHT_SINE) return null;

  const turn = Math.sign(sine);
  const tangentLength = (radius * (1 + cosine)) / bend;
  const centre = {
    x: corner.x + back.x * tangentLength - back.y * radius * turn,
    y: corner.y + back.y * tangentLength + back.x * radius * turn
  };
  const start = Math.atan2(-back.x * turn, back.y * turn);
  const sweep = (Math.acos(cosine) - Math.PI) * turn;
  const radii = { x: radius, y: radius };
  const arc = { centre, radii, rotation: 0, start, sweep };

  return arc;
};
