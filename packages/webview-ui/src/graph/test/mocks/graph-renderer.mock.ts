import type { GraphRendererMock, RendererDraw } from '../common/graph-renderer.type.ts';

const SORTED = ['sorted elements'];

/** A renderer that draws with `draw` and keeps the Path2D switch as Cytoscape's does; the switch starts at `isOnAtStart`. */
export const graphRendererMock = (draw: RendererDraw, isOnAtStart = true): GraphRendererMock => {
  const drawnWith: boolean[] = [];
  let isEnabled = isOnAtStart;
  const path2dEnabled = (isOn?: boolean): boolean => {
    isEnabled = isOn ?? isEnabled;

    return isEnabled;
  };
  const drawElements: RendererDraw = (context, elements) => {
    drawnWith.push(isEnabled);
    draw(context, elements);
  };
  const renderer: GraphRendererMock = {
    drawElements,
    getCachedZSortedEles: () => SORTED,
    path2dEnabled,
    notify: () => undefined,
    recalculateRenderedStyle: () => undefined,
    drawnWithPath2d: () => drawnWith
  };

  return renderer;
};
