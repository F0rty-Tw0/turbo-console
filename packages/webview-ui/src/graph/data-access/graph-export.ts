import type { Core } from 'cytoscape';

import { ATOM_UMBRELLA_CLASS } from '../common/graph-atom.const.ts';
import { EXPORTING_CLASS, FOLDER_NODE_CLASS } from '../common/graph.const.ts';

/** Longest side of an exported image, in px. */
const EXPORT_MAX_PX = 4096;

/** Most the export enlarges the graph, so a small graph is not blown up to a blurry image. */
const EXPORT_MAX_SCALE = 2;

/** The `cy.png` scale that keeps both sides at `EXPORT_MAX_PX` or less; `cy.png` multiplies by the device pixel ratio itself, so it is divided out here. */
const scaleOf = (cy: Core, pixelRatio: number): number => {
  const { w, h } = cy.elements(':visible').boundingBox();
  const limit = Math.min(EXPORT_MAX_SCALE, EXPORT_MAX_PX / Math.ceil(w), EXPORT_MAX_PX / Math.ceil(h));

  return limit / pixelRatio;
};

/** What `read` returns while folder titles, collapsed folder labels and umbrella counts are drawn as an export draws them; the class is removed either way. */
export const readWhileExporting = (cy: Core, read: () => string): string => {
  const boxes = cy.nodes(`:parent, .${FOLDER_NODE_CLASS}, .${ATOM_UMBRELLA_CLASS}`);

  boxes.addClass(EXPORTING_CLASS);

  try {
    return read();
  } finally {
    boxes.removeClass(EXPORTING_CLASS);
  }
};

/** The visible graph as base64 PNG at `pixelRatio`-corrected scale, folder titles, collapsed folder labels and umbrella counts drawn; a throw from `cy.png` reaches the caller, the class is removed either way. */
export const exportPngOf = (cy: Core, bg: string, pixelRatio: number): string => {
  const draw = (): string => {
    const scale = scaleOf(cy, pixelRatio);

    return cy.png({ output: 'base64', full: true, scale, bg });
  };

  return readWhileExporting(cy, draw);
};
