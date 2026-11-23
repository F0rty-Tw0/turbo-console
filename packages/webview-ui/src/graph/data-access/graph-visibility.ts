import type { Collection, Core, NodeCollection, NodeSingular } from 'cytoscape';

import { packageNodes } from './graph-boxes.ts';
import type { Viewport } from '../common/graph-page.type.ts';
import { FOLDER_NODE_CLASS } from '../common/graph.const.ts';
import type { PackageDisplay } from '../common/package-display.type.ts';
import { flooredViewportOf } from '../utils/floored-viewport.util.ts';

/** The display bypass last written on each package; a package missing here carries none and shows as `element`. */
const writtenDisplays = new WeakMap<NodeSingular, PackageDisplay>();

/** Writes `display` as a bypass on `nodes` and records it, so `showOnly` knows what each package carries. */
export const setDisplay = (nodes: NodeCollection, display: PackageDisplay): void => {
  const record = (node: NodeSingular): void => void writtenDisplays.set(node, display);

  nodes.style('display', display);
  nodes.forEach(record);
};

/**
 * Hides every package outside `visible` with a bypass `display`, which survives restyling and class changes and keeps
 * positions. Writes only the packages whose display changes, so a package never hidden carries no bypass and an open
 * with every package shown writes nothing. Write a package's display only through `setDisplay`, or this skips it.
 */
export const showOnly = (cy: Core, visible: ReadonlySet<string>): void => {
  const toHide = cy.collection();
  const toShow = cy.collection();
  const sortChanged = (node: NodeSingular): void => {
    const wanted: PackageDisplay = visible.has(node.id()) ? 'element' : 'none';
    const written = writtenDisplays.get(node) ?? 'element';
    const changed = wanted !== written;

    if (!changed) return;

    const writes = wanted === 'none' ? toHide : toShow;

    writes.merge(node);
  };

  packageNodes(cy).forEach(sortChanged);
  cy.batch((): void => {
    setDisplay(toHide, 'none');
    setDisplay(toShow, 'element');
  });
};

/**
 * What a fit frames: the visible packages, a trace's ghosts included so they stay on screen, their folder boxes, whose
 * frames reach past the packages by the box padding, the drawn collapsed folders, and the visible edges, whose bows
 * can reach past the nodes.
 */
export const framedOf = (cy: Core): Collection => {
  const shown = packageNodes(cy).filter(':visible');
  const collapsed = cy.nodes(`.${FOLDER_NODE_CLASS}:visible`);
  const lines = cy.edges(':visible');

  return shown.union(shown.parents()).union(collapsed).union(lines);
};

/** Fits the camera to `framed`, `framedOf` unless given; with nothing framed the camera stays. */
export const fitVisible = (cy: Core, paddingPx: number, framed: Collection = framedOf(cy)): void => {
  const nothingShown = framed.empty();

  if (nothingShown) return;

  cy.fit(framed, paddingPx);
};

/**
 * The floored viewport a first open uses in place of `fitVisible`, from the box that fit would get to `framed`,
 * `framedOf` unless given; `null` keeps the true fit.
 */
export const openViewportOf = (cy: Core, paddingPx: number, framed: Collection = framedOf(cy)): Viewport | null => {
  const nothingShown = framed.empty();

  if (nothingShown) return null;

  const canvas = { width: cy.width(), height: cy.height() };

  return flooredViewportOf(framed.boundingBox(), canvas, paddingPx);
};

/** Pans so the node sits at the view centre, keeping the zoom; an unknown name does nothing. */
export const centreOnNode = (cy: Core, name: string): void => {
  const node = cy.getElementById(name);
  const unknown = node.empty();

  if (unknown) return;

  cy.center(node);
};
