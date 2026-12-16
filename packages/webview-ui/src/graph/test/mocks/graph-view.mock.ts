import type { Mocked } from 'vitest';
import { vi } from 'vitest';

import { moduleCanvasMock } from './module-canvas.mock.ts';
import type { Positions } from '../../../bridge/common/graph-state.type.ts';
import type { GraphImage } from '../../common/graph-image.type.ts';
import type { GraphView, Viewport } from '../../common/graph-page.type.ts';
import type { AtomCanvas, TaskCanvas } from '../../common/task-canvas.type.ts';
import type { WidgetRects } from '../../common/widget.type.ts';

const EMPTY_IMAGE: GraphImage = { format: 'png', png: '' };

/** Rects of a canvas that drew no folder: the rows exist but no plan places one. */
const noRects = (): WidgetRects => {
  const rects: WidgetRects = { boxes: new Map(), collapsed: new Map(), selected: null, zoom: 1 };

  return rects;
};

export const taskCanvasMock = (): Mocked<TaskCanvas> => {
  const none = (): Positions => {
    const positions: Positions = {};

    return positions;
  };
  const canvas: Mocked<TaskCanvas> = {
    show: vi.fn<TaskCanvas['show']>(),
    clear: vi.fn<TaskCanvas['clear']>(),
    setPositions: vi.fn<TaskCanvas['setPositions']>(),
    positions: vi.fn<TaskCanvas['positions']>(none),
    paint: vi.fn<TaskCanvas['paint']>(),
    runStates: vi.fn<TaskCanvas['runStates']>(),
    predictions: vi.fn<TaskCanvas['predictions']>(),
    affected: vi.fn<TaskCanvas['affected']>(),
    clocks: vi.fn<TaskCanvas['clocks']>(),
    setCounts: vi.fn<TaskCanvas['setCounts']>(),
    remark: vi.fn<TaskCanvas['remark']>()
  };

  return canvas;
};

export const atomCanvasMock = (): Mocked<AtomCanvas> => {
  const canvas: Mocked<AtomCanvas> = {
    expand: vi.fn<AtomCanvas['expand']>(() => true),
    collapse: vi.fn<AtomCanvas['collapse']>(),
    setPositions: vi.fn<AtomCanvas['setPositions']>(),
    setLinkEnds: vi.fn<AtomCanvas['setLinkEnds']>(),
    setOutcomes: vi.fn<AtomCanvas['setOutcomes']>(),
    setGrabbable: vi.fn<AtomCanvas['setGrabbable']>(),
    isAtomNode: vi.fn<AtomCanvas['isAtomNode']>(() => true),
    boxOf: vi.fn<AtomCanvas['boxOf']>(() => null)
  };

  return canvas;
};

/** Every view method a spy; `viewport()` answers `camera`. */
export const graphViewMock = (camera: Viewport): Mocked<GraphView> => {
  const view: Mocked<GraphView> = {
    setGraph: vi.fn<GraphView['setGraph']>(),
    setLabels: vi.fn<GraphView['setLabels']>(),
    setPackageRuns: vi.fn<GraphView['setPackageRuns']>(),
    paint: vi.fn<GraphView['paint']>(),
    fit: vi.fn<GraphView['fit']>(),
    open: vi.fn<GraphView['open']>(),
    isFitted: vi.fn<GraphView['isFitted']>(() => false),
    setVisible: vi.fn<GraphView['setVisible']>(),
    setFocusTarget: vi.fn<GraphView['setFocusTarget']>(),
    setGhosts: vi.fn<GraphView['setGhosts']>(),
    resize: vi.fn<GraphView['resize']>(),
    centreOn: vi.fn<GraphView['centreOn']>(),
    anchorBox: vi.fn<GraphView['anchorBox']>(() => null),
    panBy: vi.fn<GraphView['panBy']>(),
    viewport: vi.fn<GraphView['viewport']>(() => camera),
    setViewport: vi.fn<GraphView['setViewport']>(),
    setGrouping: vi.fn<GraphView['setGrouping']>(),
    setPositions: vi.fn<GraphView['setPositions']>(),
    relinkFolders: vi.fn<GraphView['relinkFolders']>(),
    showFolders: vi.fn<GraphView['showFolders']>(),
    applyTheme: vi.fn<GraphView['applyTheme']>(),
    widgetRects: vi.fn<GraphView['widgetRects']>(noRects),
    markRowLess: vi.fn<GraphView['markRowLess']>(),
    exportImage: vi.fn<GraphView['exportImage']>(() => EMPTY_IMAGE),
    flowEdges: vi.fn<GraphView['flowEdges']>(() => []),
    cy: vi.fn<GraphView['cy']>(),
    tasks: taskCanvasMock(),
    atoms: atomCanvasMock(),
    modules: moduleCanvasMock()
  };

  return view;
};
