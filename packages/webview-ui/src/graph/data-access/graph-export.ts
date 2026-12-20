import type { Core } from 'cytoscape';

import { ATOM_UMBRELLA_CLASS } from '../common/graph-atom.const.ts';
import type { GraphImage } from '../common/graph-image.type.ts';
import { EXPORTING_CLASS, FOLDER_NODE_CLASS } from '../common/graph.const.ts';
import { svgOf } from './graph-svg.ts';

/** Longest side of an exported PNG, in px; a graph with a longer side in model px is exported as SVG. */
const EXPORT_MAX_PX = 4096;

/** Most the export enlarges the graph, so a small graph is not blown up to a blurry image. */
const EXPORT_MAX_SCALE = 2;

/** What `read` returns while folder titles, collapsed folder labels and umbrella counts are drawn as an export draws them; the class is removed either way. */
export const readWhileExporting = <TRead>(cy: Core, read: () => TRead): TRead => {
  const boxes = cy.nodes(`:parent, .${FOLDER_NODE_CLASS}, .${ATOM_UMBRELLA_CLASS}`);

  boxes.addClass(EXPORTING_CLASS);

  try {
    return read();
  } finally {
    boxes.removeClass(EXPORTING_CLASS);
  }
};

/**
 * The visible graph, drawn as `readWhileExporting` has it: a base64 PNG while both its sides fit `EXPORT_MAX_PX` model px,
 * else an SVG carrying `iconFont`, whatever the pixel ratio. A throw while drawing reaches the caller.
 */
export const exportImageOf = (cy: Core, bg: string, pixelRatio: number, iconFont: string): GraphImage => {
  const draw = (): GraphImage => {
    const { w, h } = cy.elements(':visible').boundingBox();
    const side = Math.max(Math.ceil(w), Math.ceil(h));

    if (side > EXPORT_MAX_PX) {
      const drawing: GraphImage = { format: 'svg', svg: svgOf(cy, bg, iconFont) };

      return drawing;
    }

    // `cy.png` multiplies by the device pixel ratio itself, so it is divided out here.
    const scale = Math.min(EXPORT_MAX_SCALE, EXPORT_MAX_PX / side) / pixelRatio;
    const picture: GraphImage = { format: 'png', png: cy.png({ output: 'base64', full: true, scale, bg }) };

    return picture;
  };

  return readWhileExporting(cy, draw);
};
