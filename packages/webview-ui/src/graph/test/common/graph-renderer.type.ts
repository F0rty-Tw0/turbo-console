/** Draws elements into a context, as Cytoscape's own `drawElements` does. */
export type RendererDraw = (context: CanvasRenderingContext2D, elements: unknown) => void;

/** The renderer members the SVG export reads, and whether Path2D was on at each draw. */
export type GraphRendererMock = {
  readonly drawElements: RendererDraw;
  readonly getCachedZSortedEles: () => unknown;
  readonly path2dEnabled: (isOn?: boolean) => boolean;
  /** What Cytoscape itself calls when a style changes or a box is measured. */
  readonly notify: () => void;
  readonly recalculateRenderedStyle: () => void;
  readonly drawnWithPath2d: () => boolean[];
};
