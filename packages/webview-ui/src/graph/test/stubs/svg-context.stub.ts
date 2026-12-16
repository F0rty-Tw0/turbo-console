import type { FontMeasure, FontMetrics } from '../../common/svg-context.type.ts';

/** How far the baseline lies above each line a text can hang on, in a font 10 px above and 4 px below its baseline. */
const BASELINES: Readonly<Record<CanvasTextBaseline, number>> = {
  alphabetic: 0,
  bottom: 4,
  hanging: -8,
  ideographic: 3,
  middle: -3,
  top: -10
};

/** Measures every text as 30 px wide, in that font. */
export const FONT_MEASURE_STUB: FontMeasure = (_text, _font, baseline) => {
  const metrics: FontMetrics = { width: 30, alphabeticBaseline: BASELINES[baseline] };

  return metrics;
};
