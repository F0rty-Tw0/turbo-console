import { SvgPath } from './svg-path.ts';
import type { Matrix, PaintProperties, SvgGradient } from '../common/svg-context.type.ts';
import { IDENTITY_MATRIX, composed, sweepOf } from '../utils/svg-geometry.util.ts';

type CubicCall = readonly [x1: number, y1: number, x2: number, y2: number, x: number, y: number];

type ArcToCall = readonly [x1: number, y1: number, x2: number, y2: number, radius: number];

type ArcCall = readonly [x: number, y: number, radius: number, start: number, end: number, isReversed?: boolean];

type EllipseCall = readonly [
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  rotation: number,
  start: number,
  end: number,
  isReversed?: boolean
];

type SavedState = {
  readonly paint: PaintProperties;
  readonly matrix: Matrix;
  readonly dash: number[];
};

/** The state of a canvas context: its drawing properties, transform and line dash, the stack `save` keeps them on, and the current path. */
export class SvgContextState implements PaintProperties {
  public fillStyle: SvgGradient | string = 'rgb(0,0,0)';

  public strokeStyle: SvgGradient | string = 'rgb(0,0,0)';

  public lineWidth = 1;

  public lineCap: CanvasLineCap = 'butt';

  public lineJoin: CanvasLineJoin = 'miter';

  public lineDashOffset = 0;

  public globalAlpha = 1;

  public globalCompositeOperation = 'source-over';

  public font = '10px sans-serif';

  public textAlign: CanvasTextAlign = 'start';

  public textBaseline: CanvasTextBaseline = 'alphabetic';

  protected matrix: Matrix = IDENTITY_MATRIX;

  protected dash: number[] = [];

  protected path = new SvgPath();

  private readonly saved: SavedState[] = [];

  public save(): void {
    const { fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, lineDashOffset } = this;
    const { globalAlpha, globalCompositeOperation, font, textAlign, textBaseline } = this;
    const stroke = { strokeStyle, lineWidth, lineCap, lineJoin, lineDashOffset };
    const paint = { fillStyle, ...stroke, globalAlpha, globalCompositeOperation, font, textAlign, textBaseline };

    this.saved.push({ paint, matrix: this.matrix, dash: this.dash });
  }

  public restore(): void {
    const state = this.saved.pop();

    if (state === undefined) return;

    Object.assign(this, state.paint);
    this.matrix = state.matrix;
    this.dash = state.dash;
  }

  public translate(x: number, y: number): void {
    this.matrix = composed(this.matrix, [1, 0, 0, 1, x, y]);
  }

  public scale(x: number, y: number): void {
    this.matrix = composed(this.matrix, [x, 0, 0, y, 0, 0]);
  }

  public rotate(angle: number): void {
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];

    this.matrix = composed(this.matrix, [cosine, sine, -sine, cosine, 0, 0]);
  }

  public setLineDash(dash: number[]): void {
    this.dash = [...dash];
  }

  public beginPath(): void {
    this.path = new SvgPath();
  }

  public closePath(): void {
    this.path.closePath();
  }

  public moveTo(x: number, y: number): void {
    this.path.moveTo(this.matrix, { x, y });
  }

  public lineTo(x: number, y: number): void {
    this.path.lineTo(this.matrix, { x, y });
  }

  public quadraticCurveTo(x1: number, y1: number, x: number, y: number): void {
    this.path.curveTo(this.matrix, [
      { x: x1, y: y1 },
      { x, y }
    ]);
  }

  public bezierCurveTo(...[x1, y1, x2, y2, x, y]: CubicCall): void {
    this.path.curveTo(this.matrix, [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
      { x, y }
    ]);
  }

  public arcTo(...[x1, y1, x2, y2, radius]: ArcToCall): void {
    const corner = { x: x1, y: y1 };
    const to = { x: x2, y: y2 };

    this.path.arcTo(this.matrix, { corner, to, radius });
  }

  public arc(...[x, y, radius, start, end, isReversed]: ArcCall): void {
    this.ellipse(x, y, radius, radius, 0, start, end, isReversed);
  }

  public ellipse(...[x, y, radiusX, radiusY, rotation, start, end, isReversed = false]: EllipseCall): void {
    const centre = { x, y };
    const radii = { x: radiusX, y: radiusY };
    const sweep = sweepOf(start, end, isReversed);

    this.path.ellipse(this.matrix, { centre, radii, rotation, start, sweep });
  }

  public rect(x: number, y: number, width: number, height: number): void {
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.closePath();
  }
}
