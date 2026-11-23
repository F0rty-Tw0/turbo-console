import cytoscape from 'cytoscape';
import type { Core } from 'cytoscape';

import { createAtomCanvas } from './graph-atom-view.ts';
import { setBoxes } from './graph-boxes.ts';
import { anchorBoxOf, viewportOf } from './graph-camera.ts';
import { exportPngOf } from './graph-export.ts';
import { createFittedCamera } from './graph-fitted.ts';
import { flowEdgesOf } from './graph-flow-edges.ts';
import { createFoldersView } from './graph-folders-view.ts';
import { setGhosts } from './graph-ghosts.ts';
import { listen } from './graph-listen.ts';
import { createModuleCanvas } from './graph-module-view.ts';
import { packageWritersOf } from './graph-package-nodes.ts';
import { applyFocusTarget, applyPaint } from './graph-paint.ts';
import { placeNodes } from './graph-place.ts';
import { markRowLess, widgetRectsOf } from './graph-rects.ts';
import { markPackageRuns } from './graph-run-marks.ts';
import { warmPackageStyles } from './graph-style-warm.ts';
import { graphStyleOf } from './graph-style.ts';
import { createTaskCanvas } from './graph-task-view.ts';
import { showOnly } from './graph-visibility.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { FlowEdgeGeometry } from '../common/flow.type.ts';
import type { FolderGroup } from '../common/folder-group.type.ts';
import type { FolderScene } from '../common/folder-scene.type.ts';
import type { GhostMarks } from '../common/ghost.type.ts';
import type { GraphFonts } from '../common/graph-card.type.ts';
import type { FoldersView, GraphView, GraphViewHandlers, PackageRuns, Viewport } from '../common/graph-page.type.ts';
import type { AnchorBox } from '../common/keep-clear.type.ts';
import type { Paint } from '../common/paint.type.ts';
import type { ThemeColors } from '../common/theme-colors.type.ts';
import type { RowPlan, WidgetRects } from '../common/widget.type.ts';

/** Bounds for fit and wheel zoom, so a two-node graph is not fitted to a giant scale. */
const MIN_ZOOM = 0.05;

const MAX_ZOOM = 2;

/**
 * Cytoscape on `container` with the preset layout (positions are node centres) and the canvas renderer. Its own resize
 * is debounced 100 ms, so until then a tap after the toolbar wraps lands where the canvas was; the camera's container
 * observer resizes in the callback of each change and ends that.
 */
const cytoscapeOn = (container: HTMLElement): Core => {
  const layout = { name: 'preset' };
  const renderer = { name: 'canvas' };
  const options = {
    container,
    layout,
    renderer,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    autounselectify: true,
    boxSelectionEnabled: false
  };

  return cytoscape(options);
};

/** Marks the package nodes, then the collapsed folders, with their run states. */
const markRunsOn = (cy: Core, folders: FoldersView, runs: PackageRuns): void => {
  markPackageRuns(cy, runs);
  folders.markRuns(runs);
};

/** Places the packages, then re-centres the collapsed folders on them. */
const placeOn = (cy: Core, folders: FoldersView, placed: Positions): void => {
  placeNodes(cy, placed);
  folders.recentre();
};

/** Paints the packages and links, then the folder boxes and collapsed folders. */
const paintOn = (cy: Core, folders: FoldersView, next: Paint): void => {
  applyPaint(cy, next);
  folders.paint(next);
};

/**
 * Labels the packages, then warms their styles in idle time: a draw labels them once, so the warm runs once per drawn
 * graph and once per relabel, never per filter change.
 */
const labelOn = (
  cy: Core,
  setLabels: GraphView['setLabels'],
  labels: ReadonlyMap<string, string>,
  sizeTexts: ReadonlyMap<string, string>
): void => {
  setLabels(labels, sizeTexts);
  warmPackageStyles(cy);
};

/** The page's canvas view: Cytoscape, the folder pass over it and the canvas events reported to `handlers`. */
export const createGraphView = (container: HTMLElement, handlers: GraphViewHandlers, fonts: GraphFonts): GraphView => {
  const cy = cytoscapeOn(container);
  const camera = createFittedCamera(cy, handlers);
  const folders = createFoldersView(cy);
  const tasks = createTaskCanvas(cy);
  const atoms = createAtomCanvas(cy);
  const modules = createModuleCanvas(cy);
  const { setGraph, setLabels } = packageWritersOf(cy);
  const view: GraphView = {
    setGraph,
    setLabels: (labels: ReadonlyMap<string, string>, sizeTexts: ReadonlyMap<string, string>): void =>
      labelOn(cy, setLabels, labels, sizeTexts),
    setPackageRuns: (runs: PackageRuns): void => markRunsOn(cy, folders, runs),
    paint: (next: Paint): void => paintOn(cy, folders, next),
    fit: camera.fit,
    open: camera.open,
    isFitted: camera.isFitted,
    setVisible: (visible: ReadonlySet<string>): void => showOnly(cy, visible),
    setFocusTarget: (name: string | null): void => applyFocusTarget(cy, name),
    setGhosts: (marks: GhostMarks, visible: ReadonlySet<string>): void => setGhosts(cy, marks, visible),
    resize: (): void => void cy.resize(),
    centreOn: camera.centreOn,
    anchorBox: (names: string[]): AnchorBox | null => anchorBoxOf(cy, names),
    panBy: camera.panBy,
    viewport: (): Viewport => viewportOf(cy),
    setViewport: camera.setViewport,
    setGrouping: (groups: FolderGroup[] | null): void => setBoxes(cy, groups),
    setPositions: (placed: Positions): void => placeOn(cy, folders, placed),
    relinkFolders: folders.relinkFolders,
    showFolders: (scene: FolderScene | null, labelOf: (folder: string) => string): void => folders.show(scene, labelOf),
    applyTheme: (colors: ThemeColors): void => void cy.style(graphStyleOf(colors, fonts.family, fonts.glyphs, fonts.cards)),
    widgetRects: (selected: string | null): WidgetRects => widgetRectsOf(cy, selected),
    markRowLess: (rows: RowPlan[]): void => markRowLess(cy, rows),
    exportPng: (bg: string): string => exportPngOf(cy, bg, window.devicePixelRatio),
    flowEdges: (): FlowEdgeGeometry[] => flowEdgesOf(cy),
    cy: (): Core => cy,
    tasks,
    atoms,
    modules
  };

  new ResizeObserver(camera.resized).observe(container);
  listen(cy, handlers);
  cy.on('dragfreeon', 'node', (): void => folders.recentre());

  return view;
};
