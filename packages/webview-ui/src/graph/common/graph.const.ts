import type { PanelWidths } from '../../bridge/common/graph-view-state.type.ts';
import type { LayoutNotice } from './graph-layouts.type.ts';
import type { PanelSide } from './panel-sash.type.ts';
import type { Column } from './roving.type.ts';
import type { ThemeColors } from './theme-colors.type.ts';

export const NODE_HEIGHT = 32;

export const NODE_PADDING_X = 24;

/** Label size in px, for both `measureText` and Cytoscape. */
export const NODE_FONT_SIZE = 13;

/** The four state classes `GraphView.paint` gives; an element has exactly one of them once painted. */
export const STATE_CLASS_NAMES: string[] = ['selected', 'highlighted', 'dimmed', 'normal'];

/** The class `GraphView.setGhosts` gives a trace's hidden path packages and their path links. */
export const GHOST_CLASS = 'ghost';

/** The class `GraphView.setFocusTarget` gives the focused package, whose label the stylesheet draws bold. */
export const FOCUS_TARGET_CLASS = 'focus-target';

export const VIEW_STATE_DEBOUNCE_MS = 250;

/** Two taps on the same package this close together are a double tap; Cytoscape's own `dbltap` window. */
export const DOUBLE_TAP_MS = 250;

export const MIN_DEPTH = 1;

export const MAX_DEPTH = 5;

export const DEFAULT_DEPTH = 1;

export const LOADING_TEXT = 'Loading packages…';

export const LAYOUT_FAILED_TEXT = 'The package graph could not be drawn';

export const FALLBACK_NOTICE_TEXT = 'Simplified layout: the layout worker failed';

/** The notice of a graph past `ELK_NODES_MAX`, laid out without ELK; its Retry forces ELK. */
export const OVERSIZE_NOTICE_TEXT = 'Simplified layout: this graph is too large for the full layout';

/** The notice of a graph ELK did not lay out in time; its Retry runs ELK again. */
export const TIMEOUT_NOTICE_TEXT = 'Simplified layout: the full layout took too long';

/** The notice while the first grouped layout runs and the flat graph stays on screen. */
export const LAYING_OUT_FOLDERS_TEXT = 'Laying out folders…';

/** The notice while the first flat layout runs and the grouped graph stays on screen. */
export const LAYING_OUT_GRAPH_TEXT = 'Laying out the graph…';

export const NO_NOTICE: LayoutNotice = { kind: 'none' };

export const FALLBACK_NOTICE: LayoutNotice = { kind: 'fallback' };

export const OVERSIZE_NOTICE: LayoutNotice = { kind: 'oversize' };

export const TIMEOUT_NOTICE: LayoutNotice = { kind: 'timeout' };

export const FIT_LABEL = 'Fit';

export const FIT_TITLE = 'Zoom to fit the whole graph';

export const RELAYOUT_LABEL = 'Re-layout';

export const RELAYOUT_TITLE = 'Lay the graph out again';

export const TIDY_LABEL = 'Tidy lines';

export const TIDY_TITLE = 'Tidy lines: move boxes off links';

export const EXPORT_LABEL = 'Export image';

export const EXPORT_TITLE = 'Save the graph as an image';

export const CLEAR_LABEL = 'Clear selection';

export const CLEAR_TITLE = 'Deselect and clear the details panel';

export const RETRY_LABEL = 'Retry';

export const RELOAD_LABEL = 'Reload';

/** The graph container's accessible name, also the page's readiness marker for the e2e tests. */
export const GRAPH_LABEL = 'Package graph';

/** The Light+ default `--vscode-descriptionForeground` (Light Modern sets `#3B3B3B`), shared by the edge and the stopped run, which both read that variable. */
const FALLBACK_DESCRIPTION = '#717171';

/** Light Modern run colours; stopped shares the description fallback. */
const FALLBACK_RUN_COLORS: ThemeColors['runs'] = {
  running: '#bf8803',
  continuous: '#388a34',
  passed: '#388a34',
  failed: '#f14c4c',
  stopped: FALLBACK_DESCRIPTION,
  'failed-to-start': '#f85149'
};

/**
 * Light Modern values (`--vscode-charts-purple` for `cached`, `--vscode-gitDecoration-modifiedResourceForeground` for
 * `affected`, `--vscode-editorWarning-foreground` for `circular`), for a page with no `--vscode-*` variables (a plain browser).
 */
export const FALLBACK_COLORS: ThemeColors = {
  background: '#ffffff',
  label: '#3b3b3b',
  edge: FALLBACK_DESCRIPTION,
  selected: '#005fb8',
  highlighted: '#1a85ff',
  circular: '#bf8803',
  frame: '#e5e5e5',
  cached: '#652d90',
  runs: FALLBACK_RUN_COLORS,
  selection: null,
  dimmedOpacity: 0.25,
  affected: '#895503',
  /** Equal to `background` and `frame`: the card is told apart only where the theme sets input colours. */
  cardFill: '#ffffff',
  cardFrame: '#e5e5e5'
};

/** The one Trusted Types policy the graph CSP allows (`trusted-types tc-elk`). */
export const ELK_POLICY_NAME = 'tc-elk';

export const FALLBACK_TIMEOUT_MS = 5000;

/**
 * The most nodes, at any depth and compounds included, a run hands ELK unless the user asked for it (Re-layout, Retry);
 * a larger graph goes straight to the fallback, since ELK never lays out 10,000 packages within `FALLBACK_TIMEOUT_MS`.
 * In the Modules view with every folder open, 5000 files send about 5350 nodes (250 folders, the root box, 50 stubs and
 * the pack wrappers in the 5000-file fixture) and stay on ELK; past about 7500 files that view goes to the folder grid
 * at once.
 */
export const ELK_NODES_MAX = 8000;

/** Starts every edge id, in Cytoscape and ELK alike: no package name holds a NUL, so no edge id is ever a node id. */
export const EDGE_ID_PREFIX = '\u0000';

/** Fallback row pitch in node heights. */
export const FALLBACK_SPACING_FACTOR = 3;

/** Starts every folder box id, in Cytoscape and ELK alike; package names never start with U+0001. */
export const FOLDER_ID_PREFIX = '\u0001';

/** Starts every collapsed folder node id; package names never start with U+0002. */
export const COLLAPSED_ID_PREFIX = '\u0002';

/** Starts every folder link id; package names never start with U+0003. */
export const FOLDER_LINK_ID_PREFIX = '\u0003';

/** Starts every component wrapper id in the ELK input; package and task names never hold U+0004. */
export const WRAPPER_ID_PREFIX = '\u0004';

export const COLLAPSED_NODE_WIDTH = 220;

export const COLLAPSED_NODE_HEIGHT = 56;

/** Widest a collapsed node's canvas label title may be, in raw text px, before it is cut with an ellipsis; its DOM row cuts its own. */
export const COLLAPSED_LABEL_MAX_PX = 116;

/** The node drawn in place of a collapsed folder's box and packages. */
export const FOLDER_NODE_CLASS = 'folder-node';

/** A collapsed node whose header row the widget pass hides, drawn too narrow for one or off screen: the canvas draws its label. */
export const ROW_LESS_CLASS = 'row-less';

/** The edge drawn for the package links between a collapsed folder and another drawn end, merged. */
export const FOLDER_LINK_CLASS = 'folder-link';

/** A box or package link the folder pass hides: the stylesheet gives it `display: none`, which `resetGhosts` never clears. */
export const FOLDER_HIDDEN_CLASS = 'folder-hidden';

/** A collapsed folder's box, hidden with its packages while the collapsed node stands in for it. */
export const BOX_COLLAPSED_CLASS = 'box-collapsed';

/** A dimmed box: frame, label and fill fade, never `opacity`, which a compound multiplies into its packages. */
export const DIMMED_BOX_CLASS = 'dimmed-box';

/** The classes a box's paint sets: the four state classes and `dimmed-box`. */
export const BOX_STATE_CLASS_NAMES: string[] = [...STATE_CLASS_NAMES, DIMMED_BOX_CLASS];

/** Room ELK leaves around a folder's packages, and Cytoscape's compound padding, in px. */
export const FOLDER_PADDING_PX = 32;

/** The class `exportImageOf` gives boxes, collapsed folders and umbrellas while it draws, so the stylesheet draws their titles and counts into the image. */
export const EXPORTING_CLASS = 'exporting';

/** The border of a package, folder box or collapsed node while not selected, highlighted ones included, in px. */
export const NODE_BORDER_PX = 1;

/** A dashed package or file border's dash and gap in px: Cytoscape's own default, written out so the legend draws the same. */
export const DASHED_BORDER_PX: number[] = [4, 2];

/** A dashed line's dash and gap in px: Cytoscape's own default, written out so the legend draws the same. */
export const DASHED_LINE_PX: number[] = [6, 3];

/** The border of a selected node, in px, drawn centred on the node's edge. */
export const SELECTED_BORDER_PX = 1.5;

/** The width of a plain edge: a model width in px that scales with zoom. */
export const EDGE_WIDTH = 0.75;

/** The width of a highlighted edge: a model width in px that scales with zoom. */
export const HIGHLIGHTED_EDGE_WIDTH = 1.25;

/** The width of a selected edge: a model width in px that scales with zoom. */
export const SELECTED_EDGE_WIDTH = 1.5;

/** The group header for packages whose path has no folder part. */
export const ROOT_FOLDER = '(root)';

/** The package Controls panel's id, which the Controls button points at outside task mode. */
export const CONTROLS_ID = 'graph-controls';

/** The package Details panel's id, which the Details button points at outside task mode. */
export const DETAILS_ID = 'graph-details';

export const CONTROLS_LABEL = 'Controls';

/** The hover title of the Controls button, whichever name its "filters on" state gives it. */
export const CONTROLS_TITLE = 'Show or hide the Controls panel (search, depth, package list)';

export const CONTROLS_FILTERED_LABEL = 'Controls (filters on)';

export const DETAILS_LABEL = 'Details';

export const DETAILS_TITLE = 'Show or hide the Details panel for the selection';

export const PANELS_LABEL = 'Panels';

export const VIEW_LABEL = 'View';

/** Shown inside the Controls button while any filter is on, next to its label. */
export const FILTERS_ON_TEXT = 'filters on';

/** Below this width the details panel overlays the canvas instead of docking beside it; `graph.css` repeats the literal. */
export const OVERLAY_MEDIA_QUERY = '(width < 960px)';

/** The least a panel is drawn at, in px. */
export const PANEL_MIN_PX = 200;

/** The least the canvas keeps beside the docked panels, in px. */
export const CANVAS_MIN_PX = 420;

const CONTROLS_WIDTH_PX = 260;

const DETAILS_WIDTH_PX = 280;

export const DEFAULT_PANEL_WIDTHS: PanelWidths = { controls: CONTROLS_WIDTH_PX, details: DETAILS_WIDTH_PX };

/** What an arrow key on a sash adds to or takes off its panel's width, in px. */
export const PANEL_KEY_STEP_PX = 16;

/** The class on the body while a sash drag runs, so the drag selects no text. */
export const SASHING_CLASS = 'is-sashing';

/** The class on the sash being dragged, which keeps its grip lit; `graph.css` styles it. */
export const SASH_DRAGGING_CLASS = 'is-dragging';

/** Each sash's accessible name. */
export const RESIZE_LABELS: Readonly<Record<PanelSide, string>> = { controls: 'Resize Controls', details: 'Resize Details' };

/** The Controls panel's section headings, in panel order. */
export const SEARCH_SECTION_TITLE = 'Search';

export const VIEW_SECTION_TITLE = 'View';

export const PACKAGES_SECTION_TITLE = 'Packages';

export const PROJECTS_SECTION_TITLE = 'Projects';

export const SEARCH_LABEL = 'Search packages';

export const DEPTH_LABEL = 'Focus depth';

export const DEPTH_HINT = 'How many links away from the focus target stay visible.';

export const DEPTH_HINT_ID = 'graph-depth-hint';

export const GROUP_BY_FOLDER_LABEL = 'Group by folder';

export const SCOPE_TOGGLE_LABEL = 'Show package scopes';

export const TAGS_LABEL = 'Tags';

export const SHOW_ALL_LABEL = 'Show all';

/** The hover title of an unpressed package Focus toggle; pressed, it reads Clear focus. */
export const FOCUS_PACKAGE_TITLE = 'Show only this package and its links up to Focus depth';

/** A package row's cells, left to right; the list keys move through them in this order. */
export const COLUMNS: Column[] = ['check', 'name', 'focus'];

/** The gap kept between anchor nodes and the details overlay's left edge. */
export const KEEP_CLEAR_MARGIN_PX = 16;

/** A graph with more packages than this opens grouped with every folder collapsed, when nothing is saved for it. */
export const LARGE_GRAPH_PACKAGES = 300;

/** A header widget's button size, and its inset from the box edge, in px. */
export const WIDGET_BUTTON_PX = 24;

export const WIDGET_INSET_PX = 8;

/** The gap between a row's children (`.widget-row { gap }` in graph.css). */
export const WIDGET_GAP_PX = 4;

/** The narrowest row, in CSS px before its scale, that shows Focus folder: a 3-digit count fills a 160 px row exactly in Chromium's Linux font, so 8 px spare keeps the "…" inside under wider fonts. */
export const ROW_FOCUS_MIN_PX = 168;

/** Header widgets hide while the box or collapsed node is under this many px wide on screen. */
export const WIDGET_MIN_BOX_PX = 120;

/** The gap between a node and its toolbar, above or below it, in px. */
export const NODE_TOOLBAR_GAP_PX = 4;

/** Under this drawn node height (`NODE_HEIGHT * zoom`) a node toolbar shows only its "…"; 16 is zoom 0.5, the row floor. */
export const NODE_TOOLBAR_MIN_PX = 16;

/** The location bar shows at most this many folder focus info lines, then one line counting the folders left. */
export const LOCATION_MAX_LINES = 3;

/** The class the graph body wears while the pointer is over a node or edge that is not a ghost: a pointer cursor on the container in it. */
export const OVER_ELEMENT_CLASS = 'over-element';

/**
 * The class the graph body wears from a pointer press until the next key press, so a script focus of the container in
 * it draws no ring.
 */
export const POINTER_FOCUS_CLASS = 'pointer-focus';

/** A package the host reveals below this zoom is first zoomed to `REVEAL_ZOOM`, so its label reads. */
export const REVEAL_ZOOM_MIN = 0.75;

export const REVEAL_ZOOM = 1;
