import type { Core } from 'cytoscape';

import { SvgContext } from './svg-context.ts';
import { EXPORT_SVG_START } from '../../bridge/common/graph-message.const.ts';
import type { FontMeasure, FontMetrics } from '../common/svg-context.type.ts';
import type { Point } from '../common/widget.type.ts';
import { decimalsOf } from '../utils/svg-geometry.util.ts';
import { textMarkupOf } from '../utils/svg-text.util.ts';

const ICON_FAMILY = 'codicon';

const NOT_DRAWING = 'svg export: the renderer cannot draw into a given context';

/** The private members of Cytoscape's canvas renderer (3.35) that draw the graph into a given context. */
type DrawingRenderer = {
  readonly drawElements: (context: unknown, elements: unknown) => void;
  readonly getCachedZSortedEles: () => unknown;
  /** Whether shapes are drawn as `Path2D`, which a recorder cannot read; a value sets it. */
  readonly path2dEnabled: (isOn?: boolean) => unknown;
};

/** Cytoscape's own core, whose `renderer` its types leave out. */
type WithRenderer = {
  readonly renderer: () => unknown;
};

const hasRenderer = (value: object): value is WithRenderer => 'renderer' in value && typeof value.renderer === 'function';

const isDrawingRenderer = (value: unknown): value is DrawingRenderer => {
  if (typeof value !== 'object' || value === null) return false;

  const members = ['drawElements', 'getCachedZSortedEles', 'path2dEnabled'];

  return members.every((name) => typeof Reflect.get(value, name) === 'function');
};

const rendererOf = (cy: Core): DrawingRenderer => {
  if (!hasRenderer(cy)) throw new Error(NOT_DRAWING);

  const renderer = cy.renderer();

  if (!isDrawingRenderer(renderer)) throw new Error(NOT_DRAWING);

  return renderer;
};

/** Measures on one canvas, made for the first text. */
const canvasMeasure = (): FontMeasure => {
  let context: CanvasRenderingContext2D | null = null;
  const measure = (text: string, font: string, baseline: CanvasTextBaseline): FontMetrics => {
    context ??= document.createElement('canvas').getContext('2d');

    if (context === null) throw new Error('svg export: no 2d canvas context to measure text');

    context.font = font;
    context.textBaseline = baseline;

    return context.measureText(text);
  };

  return measure;
};

/** Draws the graph into a recorder with `corner` at 0 0; the canvas has its `Path2D` setting back afterwards, also when a draw throws. */
const recordingOf = (cy: Core, corner: Point): SvgContext => {
  const renderer = rendererOf(cy);
  const context = new SvgContext(canvasMeasure());
  const wasOn = renderer.path2dEnabled() === true;

  context.translate(-corner.x, -corner.y);
  renderer.path2dEnabled(false);

  try {
    renderer.drawElements(context, renderer.getCachedZSortedEles());
  } finally {
    renderer.path2dEnabled(wasOn);
  }

  return context;
};

/**
 * The visible graph as an SVG document on `bg`, in model px. `iconFont` is the codicon font file as base64; it is in the
 * document only when a label draws an icon. The drawing starts at 0 0, as in a PNG: Chromium on macOS puts a text on a
 * whole px before it applies the corner of the `viewBox`, so a fraction there moves some labels by 1 px.
 */
export const svgOf = (cy: Core, bg: string, iconFont: string): string => {
  const { x1, y1, w, h } = cy.elements(':visible').boundingBox();
  const [width, height] = [decimalsOf(w), decimalsOf(h)];
  const recording = recordingOf(cy, { x: x1, y: y1 });
  const face = `<style>@font-face{font-family:${ICON_FAMILY};src:url(data:font/ttf;base64,${iconFont})}</style>`;
  const parts = [
    `${EXPORT_SVG_START} viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${textMarkupOf(bg)}"/>`,
    recording.usesFamily(ICON_FAMILY) ? face : '',
    recording.markup(),
    '</svg>'
  ];

  return parts.join('');
};
