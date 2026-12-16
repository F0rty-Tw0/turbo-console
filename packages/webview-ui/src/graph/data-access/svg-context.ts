import { SvgContextState } from './svg-context-state.ts';
import type { FontMeasure, FontMetrics, Matrix, SvgGradient } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';
import { IDENTITY_MATRIX, decimalsOf, lengthScaleOf, transformed } from '../utils/svg-geometry.util.ts';
import { colourMarkupOf, gradientMarkupOf, linearGradientOf } from '../utils/svg-paint.util.ts';
import { familiesOf, textAnchorOf, textMarkupOf } from '../utils/svg-text.util.ts';

const clearNothing: (...area: number[]) => void = () => undefined;

const pathMarkupOf = (data: string, paint: string): string => `<path d="${data}" ${paint}/>`;

/**
 * A stand-in for a 2D canvas context that records what is drawn as SVG markup. A call it cannot record throws, and so
 * does `markup` afterwards, because Cytoscape swallows what `drawImage` throws. An unlisted property is ignored.
 */
export class SvgContext extends SvgContextState {
  /** Erases nothing: the recording starts empty. */
  public readonly clearRect = clearNothing;

  public readonly createLinearGradient = linearGradientOf;

  private readonly measure: FontMeasure;

  private readonly parts: string[] = [];

  private readonly fonts = new Set<string>();

  private gradientCount = 0;

  private lastFillPaint = '';

  private refusal: Error | null = null;

  public constructor(measure: FontMeasure) {
    super();
    this.measure = measure;
  }

  public fill(): void {
    if (this.isErasing()) return;

    const data = this.path.data();
    const paint = this.fillMarkup(this.matrix);

    this.lastFillPaint = paint;
    this.parts.push(pathMarkupOf(data, paint));
  }

  /**
   * A plain-colour stroke right after the fill of the same path joins that `<path>`, so a box writes its outline once; a
   * gradient stroke stays a path of its own. SVG too paints the stroke over the fill.
   */
  public stroke(): void {
    if (this.isErasing()) return;

    const data = this.path.data();
    const paint = this.strokeMarkup(this.matrix);
    const lastPart = this.parts.at(-1);
    const filled = pathMarkupOf(data, this.lastFillPaint);
    const isJustFilled = lastPart === filled;
    const fillPaint = isJustFilled ? this.lastFillPaint : 'fill="none"';

    if (isJustFilled) this.parts.pop();

    this.parts.push(pathMarkupOf(data, `${fillPaint} ${paint}`));
  }

  public fillRect(x: number, y: number, width: number, height: number): void {
    const { path } = this;

    this.beginPath();
    this.rect(x, y, width, height);
    this.fill();
    this.path = path;
  }

  public strokeRect(x: number, y: number, width: number, height: number): void {
    const { path } = this;

    this.beginPath();
    this.rect(x, y, width, height);
    this.stroke();
    this.path = path;
  }

  public fillText(text: string, x: number, y: number): void {
    this.writeText(text, { x, y }, (matrix) => this.fillMarkup(matrix));
  }

  public strokeText(text: string, x: number, y: number): void {
    this.writeText(text, { x, y }, (matrix) => `fill="none" ${this.strokeMarkup(matrix)}`);
  }

  public measureText(text: string): FontMetrics {
    return this.measure(text, this.font, this.textBaseline);
  }

  public drawImage(): never {
    return this.refuse('drawImage');
  }

  public clip(): never {
    return this.refuse('clip');
  }

  public createPattern(): never {
    return this.refuse('createPattern');
  }

  public createRadialGradient(): never {
    return this.refuse('createRadialGradient');
  }

  /** Everything drawn so far, in order. */
  public markup(): string {
    if (this.refusal !== null) throw this.refusal;

    return this.parts.join('');
  }

  /** Whether a recorded text is written in a font that lists `family`. */
  public usesFamily(family: string): boolean {
    const fonts = Array.from(this.fonts);

    return fonts.some((font) => familiesOf(font).includes(family));
  }

  private refuse(call: string): never {
    this.refusal = new Error(`svg export: no ${call} in a recorded graph`);

    throw this.refusal;
  }

  private isErasing(): boolean {
    return this.globalCompositeOperation === 'destination-out';
  }

  private fillMarkup(matrix: Matrix): string {
    return this.paintMarkup('fill', this.fillStyle, matrix);
  }

  private strokeMarkup(matrix: Matrix): string {
    const scale = lengthScaleOf(matrix);
    const dash = this.dash.map((length) => decimalsOf(length * scale)).join(' ');
    const join = this.lineJoin === 'miter' ? 'stroke-miterlimit="10"' : `stroke-linejoin="${this.lineJoin}"`;
    const markup = [
      this.paintMarkup('stroke', this.strokeStyle, matrix),
      `stroke-width="${decimalsOf(this.lineWidth * scale)}"`,
      join
    ];

    if (this.lineCap !== 'butt') markup.push(`stroke-linecap="${this.lineCap}"`);

    if (dash !== '') markup.push(`stroke-dasharray="${dash}" stroke-dashoffset="${decimalsOf(this.lineDashOffset * scale)}"`);

    return markup.join(' ');
  }

  /** The colour attributes of a shape; a gradient also records its definition. */
  private paintMarkup(target: 'fill' | 'stroke', style: SvgGradient | string, matrix: Matrix): string {
    if (typeof style === 'string') return colourMarkupOf(target, style, this.globalAlpha);

    this.gradientCount += 1;

    const id = `graph-gradient-${this.gradientCount}`;

    this.parts.push(gradientMarkupOf(id, style, matrix));

    return colourMarkupOf(target, `url(#${id})`, this.globalAlpha);
  }

  /**
   * A text stands at its transformed point; a turned or scaled one keeps its own point and carries the transform. An SVG
   * text stands on its baseline, and not every viewer knows `dominant-baseline`, so the canvas says where that lies.
   */
  private writeText(text: string, point: Point, paintOf: (matrix: Matrix) => string): void {
    if (this.isErasing() || text === '') return;

    const { font, matrix } = this;
    const [a, b, c, d, e, f] = matrix;
    const turnAndScale = `${a} ${b} ${c} ${d}`;
    const isOnlyMoved = turnAndScale === '1 0 0 1';
    const { alphabeticBaseline } = this.measureText(text);
    const standing = { x: point.x, y: point.y - alphabeticBaseline };
    const placed = transformed(matrix, standing);
    const { x, y } = isOnlyMoved ? placed : standing;
    const transform = isOnlyMoved ? '' : ` transform="matrix(${turnAndScale} ${decimalsOf(e)} ${decimalsOf(f)})"`;
    const paintMatrix = isOnlyMoved ? matrix : IDENTITY_MATRIX;
    const paint = paintOf(paintMatrix);
    const style = `style="font:${textMarkupOf(font)}" text-anchor="${textAnchorOf(this.textAlign)}"`;
    const place = `x="${decimalsOf(x)}" y="${decimalsOf(y)}"${transform}`;

    this.fonts.add(font);
    this.parts.push(`<text ${place} xml:space="preserve" ${style} ${paint}>${textMarkupOf(text)}</text>`);
  }
}
