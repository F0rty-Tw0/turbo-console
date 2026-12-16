import type { Core } from 'cytoscape';

import { readWhileExporting } from './graph-export.ts';
import { styleText } from './graph-probe-state.ts';
import { svgOf } from './graph-svg.ts';
import type { GraphView } from '../common/graph-page.type.ts';
import type { ProbeExport, ProbeExportSource } from '../common/graph-probe-titles.type.ts';
import { EXPORTING_CLASS } from '../common/graph.const.ts';

/** The label `id` draws while an export is on (`EXPORTING_CLASS`), read as the export does; the class is removed either way. */
export const exportLabelOf = (cy: Core, id: string): string => {
  const node = cy.getElementById(id);

  node.addClass(EXPORTING_CLASS);

  try {
    return styleText(node, 'label');
  } finally {
    node.removeClass(EXPORTING_CLASS);
  }
};

/** The graph as base64 PNG at one image px per model px, so it lies pixel on pixel over the drawn SVG export. */
const pngAtOneOf = (cy: Core, bg: string): string => {
  const scale = 1 / window.devicePixelRatio;

  return cy.png({ output: 'base64', full: true, scale, bg });
};

/** The export reads of the graph `view` draws at the time of each call. */
export const probeExportOf = (view: Pick<GraphView, 'cy'>, { background, iconFont }: ProbeExportSource): ProbeExport => {
  const exportLabel = (id: string): string => exportLabelOf(view.cy(), id);
  const exportSvg = (): string => readWhileExporting(view.cy(), () => svgOf(view.cy(), background(), iconFont));
  const exportPngAtOne = (): string => readWhileExporting(view.cy(), () => pngAtOneOf(view.cy(), background()));
  const reads: ProbeExport = { exportLabel, exportSvg, exportPngAtOne };

  return reads;
};
