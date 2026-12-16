import type { EllipseArc, Matrix, RoundedCorner } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';

export const IDENTITY_MATRIX: Matrix = [1, 0, 0, 1, 0, 0];

const QUARTER_TURN = Math.PI / 2;

const FULL_TURN = Math.PI * 2;

/** Under this sine two directions count as one line. */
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

const untransformed = ([a, b, c, d, e, f]: Matrix, { x, y }: Point): Point => {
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

/** The unit vector from `from` to `to`; `null` when they are the same point. */
const directionOf = (from: Point, to: Point): Point | null => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);

  if (length === 0) return null;

  const direction = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };

  return direction;
};

/** The circle piece that rounds the corner seen from `from`; `null` when the corner is straight or has no radius. */
const cornerArcOf = (from: Point, { corner, to, radius }: RoundedCorner): EllipseArc | null => {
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

/** Path data recorded from canvas path calls: every point is transformed when it is added, as a canvas does. */
export class SvgPath {
  private readonly parts: string[] = [];

  private start: Point | null = null;

  private last: Point | null = null;

  public moveTo(matrix: Matrix, point: Point): void {
    this.start = transformed(matrix, point);
    this.add('M', [this.start]);
  }

  public lineTo(matrix: Matrix, point: Point): void {
    if (this.last === null) return void this.moveTo(matrix, point);

    this.add('L', [transformed(matrix, point)]);
  }

  /** A curve through its control points to the last of `points`: one control point draws a quadratic curve, two a cubic one. */
  public curveTo(matrix: Matrix, points: readonly [Point, ...Point[]]): void {
    const [first] = points;
    const command = points.length === 2 ? 'Q' : 'C';

    if (this.last === null) this.moveTo(matrix, first);

    const placed = points.map((point) => transformed(matrix, point));

    this.add(command, placed);
  }

  public arcTo(matrix: Matrix, rounded: RoundedCorner): void {
    if (this.last === null) this.moveTo(matrix, rounded.corner);

    const last = this.last ?? transformed(matrix, rounded.corner);
    const arc = cornerArcOf(untransformed(matrix, last), rounded);

    if (arc === null) return void this.lineTo(matrix, rounded.corner);

    this.ellipse(matrix, arc);
  }

  /** An ellipse piece as cubic curves of a quarter turn or less, with a line to its start from where the path is. */
  public ellipse(matrix: Matrix, { centre, radii, rotation, start, sweep }: EllipseArc): void {
    const [cosine, sine] = [Math.cos(rotation), Math.sin(rotation)];
    const placed = composed(matrix, [cosine * radii.x, sine * radii.x, -sine * radii.y, cosine * radii.y, centre.x, centre.y]);
    const count = Math.ceil(Math.abs(sweep) / QUARTER_TURN - STRAIGHT_SINE);
    const step = sweep / count;
    const handle = (4 / 3) * Math.tan(step / 4);

    this.lineTo(placed, { x: Math.cos(start), y: Math.sin(start) });

    for (let index = 0; index < count; index++) {
      const angle = start + step * index;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const [toX, toY] = [Math.cos(angle + step), Math.sin(angle + step)];

      this.curveTo(placed, [
        { x: x - y * handle, y: y + x * handle },
        { x: toX + toY * handle, y: toY - toX * handle },
        { x: toX, y: toY }
      ]);
    }
  }

  public closePath(): void {
    if (this.start === null) return;

    this.parts.push('Z');
    this.last = this.start;
  }

  public data(): string {
    return this.parts.join('');
  }

  private add(command: string, points: Point[]): void {
    const pairs = points.map(({ x, y }) => `${decimalsOf(x)} ${decimalsOf(y)}`);

    this.parts.push(`${command}${pairs.join(' ')}`);
    this.last = points.at(-1) ?? this.last;
  }
}
