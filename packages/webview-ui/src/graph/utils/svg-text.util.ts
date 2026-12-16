import type { FontMetrics } from '../common/svg-context.type.ts';

/** Control characters other than white space, halves of a surrogate pair, and the two codes XML 1.0 forbids besides. */
const FORBIDDEN = /(?![\t\n\r])[\p{Cc}\p{Cs}\uFFFE\uFFFF]/gu;

const MARKUP = /[&<>"]/gu;

/** The families of a canvas font, after its size. */
const FAMILIES = /px\s+(.+)$/u;

const ANCHORS: Readonly<Record<CanvasTextAlign, string>> = {
  start: 'start',
  left: 'start',
  center: 'middle',
  right: 'end',
  end: 'end'
};

/** `text` as XML character data or as an attribute value: markup characters escaped, forbidden ones dropped, white space kept. */
export const textMarkupOf = (text: string): string => {
  const allowed = text.replaceAll(FORBIDDEN, '');

  return allowed.replaceAll(MARKUP, (character) => `&#${character.charCodeAt(0)};`);
};

/** The family names of a canvas font, without their quotes. */
export const familiesOf = (font: string): string[] => {
  const list = FAMILIES.exec(font)?.[1] ?? '';

  return list.split(',').map((family) => family.trim().replaceAll(/^["']|["']$/gu, ''));
};

export const textAnchorOf = (align: CanvasTextAlign): string => ANCHORS[align];

/** How far below the canvas text position the baseline lies: an SVG text stands on its baseline, and not every viewer knows `dominant-baseline`. */
export const baselineShiftOf = (baseline: CanvasTextBaseline, metrics: FontMetrics): number => {
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent, hangingBaseline, ideographicBaseline } = metrics;
  const shifts: Readonly<Record<CanvasTextBaseline, number>> = {
    alphabetic: 0,
    bottom: -descent,
    hanging: hangingBaseline,
    ideographic: ideographicBaseline,
    middle: (ascent - descent) / 2,
    top: ascent
  };

  return shifts[baseline];
};
