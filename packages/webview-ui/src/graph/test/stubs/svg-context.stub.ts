import type { FontMetrics } from '../../common/svg-context.type.ts';

/** A font 10 px above and 4 px below its baseline, for a text 30 px wide. */
export const FONT_METRICS_STUB: FontMetrics = {
  width: 30,
  fontBoundingBoxAscent: 10,
  fontBoundingBoxDescent: 4,
  hangingBaseline: 8,
  ideographicBaseline: -3
};
