import iconFont from '@vscode/codicons/dist/codicon.ttf';

import { createBridge } from '../bridge/data-access/create-bridge.ts';
import { REDUCED_MOTION_QUERY } from './common/flow.const.ts';
import type { FlowControl, FlowEdgeGeometry } from './common/flow.type.ts';
import { ATOM_CHIP_FONT_PX } from './common/graph-atom.const.ts';
import type { CardMeasures, GraphFonts } from './common/graph-card.type.ts';
import { CODICON_FONT, CODICON_WAIT_MS, GLYPH_CODE_POINTS, GLYPH_FALLBACK_WARNING } from './common/graph-glyph.const.ts';
import type { FlowFactory, GraphController, GraphView, GraphViewFactory, Viewport } from './common/graph-page.type.ts';
import type { GraphProbe } from './common/graph-probe.type.ts';
import { NODE_FONT_SIZE, OVERLAY_MEDIA_QUERY, VIEW_STATE_DEBOUNCE_MS } from './common/graph.const.ts';
import type { ThemeColors } from './common/theme-colors.type.ts';
import { cardClockPorts } from './data-access/card-clock-ports.ts';
// Imported before any module that loads Cytoscape: elk-client creates the one `tc-elk` policy as it loads.
import { createElk } from './data-access/elk-client.ts';
import { breadthfirstPositions } from './data-access/fallback-layout.ts';
import { createGraphProbe, exposeProbe } from './data-access/graph-probe.ts';
import { createGraphView } from './data-access/graph-view.ts';
import { boxTitleSizerOf, cardSizerOf, labelSizer, taskSizerOf, textMeasure } from './data-access/label-measure.ts';
import { createLayoutRunner } from './data-access/layout-runner.ts';
import { createViewStateSaver } from './data-access/view-state-saver.ts';
import { createGraphController } from './domain-logic/graph-controller.ts';
import { GraphFlow } from './domain-logic/graph-flow.ts';
import { GraphLegend } from './domain-logic/graph-legend.ts';
import { buildControls } from './ui/controls-elements.ts';
import { fitFlowCanvas } from './ui/flow-canvas.ts';
import { detailsViews, moduleViews, taskDetailsViews, taskViews, widgetViews } from './ui/graph-views.ts';
import { renderLegend } from './ui/legend-elements.ts';
import { buildPage } from './ui/page-elements.ts';
import { codiconReadyOf } from './utils/codicon-ready.util.ts';
import { layoutTimeoutOf } from './utils/layout-timeout.util.ts';
import { themeColorsOf } from './utils/theme-colors.util.ts';

// Canvas `ctx.font` cannot resolve `var(--vscode-font-family)`, so labels are measured in the body's computed family.
const fontFamily = getComputedStyle(document.body).fontFamily;

/** The graph colours from `body`'s computed theme variables, read now. */
const themeColors = (): ThemeColors => {
  const style = getComputedStyle(document.body);

  return themeColorsOf((name: string): string => style.getPropertyValue(name));
};

const background = (): string => {
  const colors = themeColors();

  return colors.background;
};

const bridge = createBridge();
const page = buildPage();
const saver = createViewStateSaver(bridge.saveState, VIEW_STATE_DEBOUNCE_MS);
const runner = createLayoutRunner({ createElk, timeoutMs: layoutTimeoutOf(window), fallback: breadthfirstPositions });
const now = (): number => performance.now();
const after = (run: () => void, ms: number): number => window.setTimeout(run, ms);
const overlay = window.matchMedia(OVERLAY_MEDIA_QUERY);
const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
const createFlow: FlowFactory = (view: GraphView): FlowControl => {
  const flow = new GraphFlow({
    canvas: page.flow,
    container: page.container,
    edges: (): FlowEdgeGeometry[] => view.flowEdges(),
    viewport: (): Viewport => view.viewport(),
    now,
    frame: (run: () => void): number => requestAnimationFrame(run),
    cancelFrame: (id: number): void => cancelAnimationFrame(id),
    after,
    cancelAfter: (id: number): void => window.clearTimeout(id),
    isReduced: (): boolean => reducedMotion.matches
  });

  return flow;
};

const controllerOf = (glyphs: boolean): GraphController => {
  const measure = textMeasure(`${NODE_FONT_SIZE}px ${fontFamily}`);
  const glyphMeasure = textMeasure(`${NODE_FONT_SIZE}px codicon, ${fontFamily}`);
  const boldMeasure = textMeasure(`bold ${NODE_FONT_SIZE}px ${fontFamily}`);
  const boldGlyphMeasure = textMeasure(`bold ${NODE_FONT_SIZE}px codicon, ${fontFamily}`);
  const chipMeasure = textMeasure(`${ATOM_CHIP_FONT_PX}px ${fontFamily}`);
  const glyphCards: CardMeasures = { regular: glyphMeasure, bold: boldGlyphMeasure };
  const plainCards: CardMeasures = { regular: measure, bold: boldMeasure };
  const cards = glyphs ? glyphCards : plainCards;
  const fonts: GraphFonts = { family: fontFamily, glyphs, cards, icon: iconFont };
  const createView: GraphViewFactory = (container, handlers) => createGraphView(container, handlers, fonts);
  const controller = createGraphController({
    bridge,
    page,
    createView,
    createFlow,
    runner,
    saver,
    sizeOf: labelSizer(measure),
    taskSizeOf: taskSizerOf(glyphs, measure, glyphMeasure),
    boxTitleSizeOf: boxTitleSizerOf(glyphs, measure, glyphMeasure),
    cardSizeOf: cardSizerOf(glyphs, boldMeasure, boldGlyphMeasure),
    chipMeasure,
    glyphs,
    measure,
    now,
    clockPorts: cardClockPorts,
    build: buildControls,
    views: detailsViews,
    widgetViews,
    taskViews,
    taskDetailsViews,
    moduleViews,
    overlay,
    background
  });

  return controller;
};

const applyThemeTo = (controller: GraphController, legend: GraphLegend): void => {
  const colors = themeColors();

  controller.view.applyTheme(colors);
  controller.flow.setColor(colors.background);
  legend.themed(colors);
};

const flushWhenHidden = (): void => {
  if (document.visibilityState === 'hidden') saver.flush();
};

const observePage = (controller: GraphController, legend: GraphLegend): void => {
  const applyTheme = (): void => applyThemeTo(controller, legend);
  /** Reduced motion turned on mid-flow ends the dashes now, not at the idle stop. */
  const stopFlowWhenReduced = (): void => {
    if (reducedMotion.matches) controller.flow.stop();
  };
  const themeObserver = new MutationObserver(applyTheme);
  const flowSizer = new ResizeObserver((): void => fitFlowCanvas(page.flow, page.container));
  const showClock = (): void => controller.clockShown();

  applyTheme();
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  flowSizer.observe(page.container);
  reducedMotion.addEventListener('change', stopFlowWhenReduced);
  document.addEventListener('visibilitychange', flushWhenHidden);
  document.addEventListener('visibilitychange', showClock);
  addEventListener('pagehide', saver.flush);
};

/**
 * Everything that needs the glyph decision. The page root goes into the document in the same synchronous run as
 * `bridge.onMessage`: the e2e page object posts as soon as the container shows, so a container shown earlier drops the first state.
 */
const start = (glyphs: boolean): void => {
  document.body.append(page.root);

  const controller = controllerOf(glyphs);
  const legend = new GraphLegend((colors, affected): void => renderLegend(page, colors, affected));
  const receive = (message: unknown): void => {
    controller.receive(message);
    legend.received(message);
  };

  observePage(controller, legend);
  bridge.onMessage(receive);
  bridge.ready();
  exposeProbe(window, (): GraphProbe => createGraphProbe(controller.view, controller.facts, { background, iconFont }));
};

const loadCodicon = async (): Promise<unknown[]> => document.fonts.load(CODICON_FONT, GLYPH_CODE_POINTS.pass);

const startWhenFontSettles = async (): Promise<void> => {
  const glyphs = await codiconReadyOf(loadCodicon, CODICON_WAIT_MS, after);

  if (!glyphs) console.warn(GLYPH_FALLBACK_WARNING);

  start(glyphs);
};

void startWhenFontSettles();
