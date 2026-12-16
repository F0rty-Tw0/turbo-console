import type { Position } from '../../../bridge/common/graph-state.type.ts';
import type { ProbeExportSource } from '../../common/graph-probe-titles.type.ts';
import type { GraphProbe } from '../../common/graph-probe.type.ts';
import { NO_INSPECTION } from '../../common/inspection.const.ts';

const ORIGIN: Position = { x: 0, y: 0 };

export const GRAPH_PROBE_STUB: GraphProbe = {
  nodes: () => [],
  edges: () => [],
  labelFit: () => null,
  edgeLines: () => [],
  folderLinkLines: () => [],
  edgeColor: () => '',
  selected: () => null,
  zoom: () => 1,
  pan: () => ORIGIN,
  renderCount: () => 0,
  forceRender: () => undefined,
  drawWithoutLayers: () => undefined,
  dirtyEdgeEndIds: () => [],
  firstFrameMs: () => null,
  layoutEngine: () => null,
  visibleIds: () => [],
  grouped: () => false,
  folders: () => [],
  folderLinks: () => [],
  boxTitles: () => [],
  exportLabel: () => '',
  exportSvg: () => '',
  exportPngAtOne: () => '',
  toggleMs: () => null,
  atomToggleMs: () => null,
  controlsBuiltMs: () => null,
  filterAppliedMs: () => null,
  inspection: () => NO_INSPECTION,
  detailsBuiltMs: () => null,
  pickingBuiltMs: () => null,
  traceMs: () => null
};

/** What a probe exports with: a dark background and a font file of three bytes. */
export const PROBE_EXPORT_SOURCE_STUB: ProbeExportSource = { background: () => '#1f1f1f', iconFont: 'AAEC' };
