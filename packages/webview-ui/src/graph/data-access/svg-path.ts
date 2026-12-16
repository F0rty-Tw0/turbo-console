import type { EllipseArc, Matrix, RoundedCorner } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';
import { composed, cornerArcOf, curveCountOf, decimalsOf, transformed, untransformed } from '../utils/svg-geometry.util.ts';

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
    const count = curveCountOf(sweep);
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
