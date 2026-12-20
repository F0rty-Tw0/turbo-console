import type { Core } from 'cytoscape';

import type { Bridge } from '../../bridge/common/bridge.type.ts';
import type { GraphEdge, GraphPackage, GraphRunState, Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { GraphViewState, PackageViewState } from '../../bridge/common/graph-view-state.type.ts';
import type { CardClockPorts } from './card-clock.type.ts';
import type { ControlsElements } from './controls-elements.type.ts';
import type { DetailsViews } from './details.type.ts';
import type { FlowControl, FlowEdgeGeometry } from './flow.type.ts';
import type { FolderGroup } from './folder-group.type.ts';
import type { FolderScene } from './folder-scene.type.ts';
import type { GhostMarks } from './ghost.type.ts';
import type { GraphImage } from './graph-image.type.ts';
import type { ProbeFacts } from './graph-probe.type.ts';
import type { AnchorBox } from './keep-clear.type.ts';
import type { LayoutRunner } from './layout.type.ts';
import type { WatchedMediaQuery } from './media-query.type.ts';
import type { ModuleCanvas } from './module-canvas.type.ts';
import type { ModulePanelViews } from './module-panels.type.ts';
import type { NodeSize } from './node-size.type.ts';
import type { PageElements } from './page-elements.type.ts';
import type { Paint } from './paint.type.ts';
import type { AtomCanvas, TaskCanvas } from './task-canvas.type.ts';
import type { CardSizerDeps, TaskChipDeps } from './task-chip-deps.type.ts';
import type { TaskControlsViews } from './task-controls.type.ts';
import type { TaskDetailsViews } from './task-details.type.ts';
import type { ThemeColors } from './theme-colors.type.ts';
import type { RowPlan, WidgetRects, WidgetViews } from './widget.type.ts';

/** The controls fields of the saved view state: `GraphControls` keeps all but `collapsed`, which `GraphFiltering` adds; the selection's saves carry them along. */
export type ControlsViewFields = Pick<
  GraphViewState,
  'controlsOpen' | 'search' | 'depth' | 'hidden' | 'focus' | 'tags' | 'grouped' | 'collapsed'
>;

/** Debounces view-state saves; `flush` saves a pending state at once. */
export type ViewStateSaver<TState = GraphViewState> = {
  readonly schedule: (state: TState) => void;
  readonly flush: () => void;
};

/** The package graph's saver: `ViewStateModes` adds the mode, the task view and the panel widths to each state before it is saved. */
export type PackageSaver = ViewStateSaver<PackageViewState>;

export type NodeSizer = (name: string) => NodeSize;

/** Package name → the run state drawn on it. */
export type PackageRuns = ReadonlyMap<string, GraphRunState>;

/** The raw width of `text` in the label font, in px, no padding. */
export type TextMeasure = (text: string) => number;

/** What sizes an umbrella: `name` its task name line, `chips` the text of its count chips, `glyphs` whether chips carry glyphs. */
export type UmbrellaSizers = {
  readonly name: NodeSizer;
  readonly chips: TextMeasure;
  readonly glyphs: boolean;
};

export type Viewport = {
  readonly zoom: number;
  readonly pan: Position;
};

/** A dropped drag: every package's centre, and the ids of the edges with an end in the dropped node or below it. */
export type GraphDrag = {
  readonly positions: Positions;
  readonly touched: string[];
};

/** What the Cytoscape view reports back; names are package names. */
export type GraphViewHandlers = {
  readonly onTapNode: (name: string) => void;
  /** A link tapped on the canvas; `source` depends on `target`. */
  readonly onTapEdge: (source: string, target: string) => void;
  /** A tap on a folder link; its ends are drawn ids, a package name or a collapsed folder id. */
  readonly onTapBundle: (source: string, target: string) => void;
  readonly onTapBackground: () => void;
  /** A tap on a folder box outside its packages or on a collapsed folder; `folder` is the key (`''` the root). */
  readonly onTapFolder: (folder: string) => void;
  readonly onDoubleTapNode: (name: string) => void;
  /** Two taps on the same box or the same collapsed folder within `DOUBLE_TAP_MS`, after the second `onTapFolder`. */
  readonly onDoubleTapFolder: (folder: string) => void;
  /** After the user dropped a dragged node or box: every node's centre and the edges that moved with it. */
  readonly onDragEnd: (drag: GraphDrag) => void;
  readonly onViewport: () => void;
  /** After a container resize re-fitted the camera; the panels overlaying the canvas keep clear again. */
  readonly onRefit: () => void;
  /** The pointer entered a node (`name` its id) or left it (`null`); only task mode paints it. */
  readonly onHoverNode: (name: string | null) => void;
  /** Each Cytoscape `render` event (a drawn frame). */
  readonly onRender: () => void;
};

/** The folder pass over the boxes `setGrouping` drew: collapsed folders, folder links and the classes that hide what they replace. */
export type FoldersView = {
  /**
   * Hides collapsed and unshown boxes and the package links a collapsed folder replaces, then draws collapsed nodes and
   * folder links, re-labelling only the links it adds or whose ends or count changed; `null` removes them.
   */
  readonly show: (scene: FolderScene | null, labelOf: (folder: string) => string) => void;
  /** Classes boxes, collapsed nodes and folder links; `show` re-applies the last paint to what it draws. */
  readonly paint: (paint: Paint) => void;
  /** Moves each collapsed node to the centre of all its packages, hidden ones included, and re-labels every folder link. */
  readonly recentre: () => void;
  /** Re-labels every folder link on its line as drawn now: after a layout, a reopen or a drag moved its ends. */
  readonly relinkFolders: () => void;
  /** Keeps the run states the collapsed nodes show and marks them now; `show` re-marks the nodes it draws (spec D13). */
  readonly markRuns: (runs: PackageRuns) => void;
};

/** The Cytoscape canvas view of one page. */
export type GraphView = {
  readonly setGraph: (packages: string[], edges: GraphEdge[], positions: Positions, sizeOf: NodeSizer) => void;
  /**
   * Gives each drawn package node its label text and a box that fits it and its sizing text (`sizeTexts`, else its name),
   * measured by the `setGraph` sizer; positions and the camera stay as they are. Before any `setGraph` it does nothing.
   */
  readonly setLabels: (labels: ReadonlyMap<string, string>, sizeTexts: ReadonlyMap<string, string>) => void;
  /** Gives each package node and each collapsed folder node the run state of its tasks; no state clears the run classes (spec D13). */
  readonly setPackageRuns: (runs: PackageRuns) => void;
  /** Gives each package, link, box, collapsed folder and folder link its state class. */
  readonly paint: (paint: Paint) => void;
  /** Fits the camera to the visible nodes; with none visible it does nothing. */
  readonly fit: () => void;
  /**
   * The first automatic fit of a graph with no saved camera: the true fit, or `OPEN_ZOOM_FLOOR` at the top-centre of the fit
   * box when the fit is below it; it leaves the camera not fitted then. Fit, refits and mode switches use `fit`.
   */
  readonly open: () => void;
  /**
   * Whether the camera is where a fit left it: `fit` and an `open` at the true fit set it, an `open` at the floor leaves it
   * false; a gesture that moved it, `setViewport` and `centreOn` clear it, a keep-clear `panBy` does not.
   */
  readonly isFitted: () => boolean;
  /** Shows exactly these package names; the rest are hidden, not moved. */
  readonly setVisible: (visible: ReadonlySet<string>) => void;
  /** Draws the focused package's label bold; `null` (no focus, or a folder focus) draws none bold. */
  readonly setFocusTarget: (name: string | null) => void;
  /** Draws the trace's hidden path packages as ghosts; empty marks clear them. Call after every `setVisible`, which hides a ghost again. */
  readonly setGhosts: (marks: GhostMarks, visible: ReadonlySet<string>) => void;
  /** Re-measures the container, keeping zoom and pan. */
  readonly resize: () => void;
  /** Pans so the named package sits at the view centre, keeping the zoom. */
  readonly centreOn: (name: string) => void;
  /** The horizontal span of the named visible packages in container px; `null` when none is visible. */
  readonly anchorBox: (names: string[]) => AnchorBox | null;
  /** Pans horizontally by `dx` rendered px with no animation, keeping the zoom. */
  readonly panBy: (dx: number) => void;
  readonly viewport: () => Viewport;
  readonly setViewport: (zoom: number, pan: Position) => void;
  /** Draws one box per group around its packages, or none for `null`; positions are unchanged, call `setPositions` after. */
  readonly setGrouping: (groups: FolderGroup[] | null) => void;
  /** Places the packages, then re-centres the collapsed folders on them. */
  readonly setPositions: (positions: Positions) => void;
  /** Re-labels every folder link (`FoldersView.relinkFolders`); call after `setPositions`, the labels follow the lines. */
  readonly relinkFolders: () => void;
  /** The folder pass (`FoldersView.show`); call after every `setVisible` and `setGhosts`. */
  readonly showFolders: (scene: FolderScene | null, labelOf: (folder: string) => string) => void;
  readonly applyTheme: (colors: ThemeColors) => void;
  /** The drawn folder boxes and collapsed nodes, and the `selected` package while drawn, in container px. */
  readonly widgetRects: (selected: string | null) => WidgetRects;
  /** Draws the canvas label on each collapsed folder with no row in `rows`, and clears it from the rest. */
  readonly markRowLess: (rows: RowPlan[]) => void;
  /** The whole graph as an image, a PNG or past 4096 px an SVG, folder titles drawn on the boxes; throws when it cannot be drawn. */
  readonly exportImage: (bg: string) => GraphImage;
  /** The highlighted task edges drawn now, in model coordinates, for the flow overlay; never a package graph edge. */
  readonly flowEdges: () => FlowEdgeGeometry[];
  /** For the test probe only. */
  readonly cy: () => Core;
  /** The task graph on the same core; task mode draws here, and package mode never draws at once. */
  readonly tasks: TaskCanvas;
  /** The Atomizer groups on the task graph: an expanded umbrella's box and file nodes. */
  readonly atoms: AtomCanvas;
  /** One package's modules on the same core; modules mode draws here, and neither other mode draws meanwhile. */
  readonly modules: ModuleCanvas;
};

export type GraphViewFactory = (container: HTMLElement, handlers: GraphViewHandlers) => GraphView;

export type FlowFactory = (view: GraphView) => FlowControl;

type GraphControllerOwnDeps = {
  readonly bridge: Bridge;
  readonly page: PageElements;
  readonly createView: GraphViewFactory;
  /** Builds the flow overlay over the view, once, right after `createView`. */
  readonly createFlow: FlowFactory;
  readonly runner: LayoutRunner;
  readonly saver: ViewStateSaver;
  readonly sizeOf: NodeSizer;
  /** Sizes umbrella task names; plain tasks use `cardSizeOf`, the package graph keeps `sizeOf`. */
  readonly taskSizeOf: NodeSizer;
  /** Sizes package task box titles, glyph included when the page draws glyphs. */
  readonly boxTitleSizeOf: NodeSizer;
  /** What a collapsed folder's title is cut to fit with. */
  readonly measure: TextMeasure;
  readonly now: () => number;
  /** The browser timers and visibility the card clock ticks with. */
  readonly clockPorts: CardClockPorts;
  /** `buildControls`, handed in because `domain-logic` may not import `ui`. */
  readonly build: (groups: FolderGroup[], tags: string[], graph: DrawnGraph) => ControlsElements;
  /** The details view builders, handed in because `domain-logic` may not import `ui`. */
  readonly views: DetailsViews;
  /** The canvas widget builders, handed in because `domain-logic` may not import `ui`. */
  readonly widgetViews: WidgetViews;
  /** The task Controls builders, handed in because `domain-logic` may not import `ui`. */
  readonly taskViews: TaskControlsViews;
  /** The task side panel builders, handed in for the same reason. */
  readonly taskDetailsViews: TaskDetailsViews;
  /** The module panel builders, handed in for the same reason. */
  readonly moduleViews: ModulePanelViews;
  /** `window.matchMedia(OVERLAY_MEDIA_QUERY)`: while it matches, the details panel overlays the canvas. */
  readonly overlay: WatchedMediaQuery;
  /** The computed `--vscode-editor-background` of `body`, read at each export. */
  readonly background: () => string;
};

export type GraphControllerDeps = GraphControllerOwnDeps & TaskChipDeps & CardSizerDeps;

/** The graph the page shows: its hash, package names and records, its drawable edges, and its package labels. */
export type DrawnGraph = {
  readonly hash: string;
  readonly packages: string[];
  readonly infos: GraphPackage[];
  readonly edges: GraphEdge[];
  /** Whether package labels keep their `@scope/`; a same-hash state can flip it, and only the labels follow. */
  readonly scopeShown: boolean;
  /** Each package's node and row text, keyed by package name; never holds `//`. */
  readonly labels: ReadonlyMap<string, string>;
};

export type GraphController = {
  readonly receive: (message: unknown) => void;
  /** Called when the page becomes visible; the card clock writes the caught-up time at once. */
  readonly clockShown: () => void;
  readonly view: GraphView;
  readonly flow: FlowControl;
  readonly facts: ProbeFacts;
};
