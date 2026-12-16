import { rgbaOf } from './colour-parse.util.ts';
import { decimalsOf, transformed } from './svg-geometry.util.ts';
import { textMarkupOf } from './svg-text.util.ts';
import type { GradientStop, Matrix, SvgGradient } from '../common/svg-context.type.ts';

/** What a colour paints: the inside of a shape, its line, or a gradient stop. */
type PaintTarget = 'fill' | 'stop' | 'stroke';

/** The colour attribute of `target`, with its opacity apart: not every viewer reads `rgba()` in an attribute. */
export const colourMarkupOf = (target: PaintTarget, colour: string, alpha: number): string => {
  const name = target === 'stop' ? 'stop-color' : target;
  const rgba = rgbaOf(colour);
  const [red = 0, green = 0, blue = 0, ownAlpha = 1] = rgba ?? [];
  const channels = [red, green, blue];
  const bytes = channels.map((channel) => Math.round(channel * 255));
  const rgb = `rgb(${bytes.join(',')})`;
  const asWritten = textMarkupOf(colour);
  const plain = rgba === null ? asWritten : rgb;
  const opacity = Math.round(alpha * ownAlpha * 10_000) / 10_000;
  const opacityMarkup = opacity === 1 ? '' : ` ${target}-opacity="${opacity}"`;

  return `${name}="${plain}"${opacityMarkup}`;
};

/** A gradient as `createLinearGradient` makes it; the stops are added afterwards. */
export const linearGradientOf = (x1: number, y1: number, x2: number, y2: number): SvgGradient => {
  const stops: GradientStop[] = [];
  const from = { x: x1, y: y1 };
  const to = { x: x2, y: y2 };
  const addColorStop = (offset: number, colour: string): void => {
    stops.push({ offset, colour });
  };
  const gradient = { from, to, stops, addColorStop };

  return gradient;
};

/** A gradient definition for a shape drawn under `matrix`; the canvas transforms a gradient when it paints, not when it is made. */
export const gradientMarkupOf = (id: string, gradient: SvgGradient, matrix: Matrix): string => {
  const from = transformed(matrix, gradient.from);
  const to = transformed(matrix, gradient.to);
  const start = `x1="${decimalsOf(from.x)}" y1="${decimalsOf(from.y)}"`;
  const end = `x2="${decimalsOf(to.x)}" y2="${decimalsOf(to.y)}"`;
  const stops = gradient.stops.map(({ offset, colour }) => `<stop offset="${offset}" ${colourMarkupOf('stop', colour, 1)}/>`);

  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${start} ${end}>${stops.join('')}</linearGradient>`;
};
