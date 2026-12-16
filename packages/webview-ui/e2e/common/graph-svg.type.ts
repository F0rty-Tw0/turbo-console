/** One graph exported twice at the same moment: the SVG document, and the base64 PNG of the same drawing at scale 1. */
export type ExportPair = {
  readonly svg: string;
  readonly png: string;
};

/** The two base64 PNGs of one size to compare, and the channel difference a pixel may have and still count as the same. */
export type PixelComparison = {
  readonly drawn: string;
  readonly expected: string;
  readonly tolerance: number;
};
