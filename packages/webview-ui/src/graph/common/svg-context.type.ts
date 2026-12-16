import type { Point } from './widget.type.ts';

/** A canvas transform `[a, b, c, d, e, f]`: a point lands on `a·x + c·y + e`, `b·x + d·y + f`. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/** A canvas `arcTo`: a line towards `corner`, rounded with `radius`, that turns towards `to`. */
export type RoundedCorner = {
  readonly corner: Point;
  readonly to: Point;
  readonly radius: number;
};

/** A piece of an ellipse, in radians; a negative `sweep` runs the other way round. */
export type EllipseArc = {
  readonly centre: Point;
  readonly radii: Point;
  readonly rotation: number;
  readonly start: number;
  readonly sweep: number;
};

/** The canvas measures a recorded text needs; `alphabeticBaseline` is how far the baseline lies above the line the text hangs on. */
export type FontMetrics = Pick<TextMetrics, 'width' | 'alphabeticBaseline'>;

/** Measures a text in a canvas `font`, hung on its `baseline` line. */
export type FontMeasure = (text: string, font: string, baseline: CanvasTextBaseline) => FontMetrics;

/** One colour of a gradient, at `offset` 0 to 1. */
export type GradientStop = {
  readonly offset: number;
  readonly colour: string;
};

/** A linear gradient from `from` to `to`, in the coordinates of the shape it paints. */
export type SvgGradient = {
  readonly from: Point;
  readonly to: Point;
  readonly stops: GradientStop[];
  readonly addColorStop: (offset: number, colour: string) => void;
};

/** The drawing properties `save` keeps and `restore` brings back. */
export type PaintProperties = {
  readonly fillStyle: SvgGradient | string;
  readonly strokeStyle: SvgGradient | string;
  readonly lineWidth: number;
  readonly lineCap: CanvasLineCap;
  readonly lineJoin: CanvasLineJoin;
  readonly lineDashOffset: number;
  readonly globalAlpha: number;
  readonly globalCompositeOperation: string;
  readonly font: string;
  readonly textAlign: CanvasTextAlign;
  readonly textBaseline: CanvasTextBaseline;
};
