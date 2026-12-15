import type {
  EdgeRoute,
  GraphEdge,
  GraphPackage,
  GraphReady,
  Position,
  Positions,
  Routes
} from '../../../bridge/common/graph-state.type.ts';
import type { GraphViewState } from '../../../bridge/common/graph-view-state.type.ts';
import { edgeIdOf } from '../../utils/edge-id.util.ts';
import { freshViewStateOf } from '../../utils/fresh-view-state.util.ts';

const packageOf = (name: string, path: string): GraphPackage => {
  const pkg: GraphPackage = { name, bareName: name, path, tags: [], taskCount: 0 };

  return pkg;
};

const positionsOf = (x: number): Positions => {
  const web: Position = { x, y: 0 };
  const ui: Position = { x, y: 100 };
  const core: Position = { x, y: 200 };
  const positions: Positions = { web, ui, core };

  return positions;
};

const PACKAGES: GraphPackage[] = [packageOf('web', 'apps/web'), packageOf('ui', 'packages/ui'), packageOf('core', 'packages/core')];

const EDGES: GraphEdge[] = [
  { source: 'web', target: 'ui' },
  { source: 'ui', target: 'core' }
];

export const FLAT_POSITIONS_STUB: Positions = positionsOf(0);

export const GROUPED_POSITIONS_STUB: Positions = positionsOf(10);

export const DRAGGED_POSITIONS_STUB: Positions = positionsOf(20);

export const OTHER_POSITIONS_STUB: Positions = positionsOf(30);

/** `web` in `apps`, `ui` and `core` in `packages`; the flat layout cached, the grouped one not. */
export const STATE_STUB: GraphReady = {
  kind: 'graph',
  singlePackage: false,
  rootLabel: null,
  scopeShown: true,
  scriptsShown: true,
  predictionShown: false,
  affectedShown: false,
  hash: 'h1',
  packages: PACKAGES,
  edges: EDGES,
  positions: FLAT_POSITIONS_STUB,
  routes: null,
  folderRoutes: null,
  folderPositions: null,
  tasks: [],
  atomGroups: []
};

const FRESH: GraphViewState = freshViewStateOf('h1');

export const SAVED_FLAT_STUB: GraphViewState = { ...FRESH, grouped: false };

export const SAVED_GROUPED_STUB: GraphViewState = { ...FRESH, grouped: true };

const appOf = (_slot: unknown, index: number): GraphPackage => {
  const app = packageOf(`app${index}`, `apps/app${index}`);

  return app;
};

const LARGE_PACKAGES: GraphPackage[] = Array.from({ length: 301 }, appOf);

/** 301 packages in `apps` with no layout cached: a large graph. */
export const LARGE_STATE_STUB: GraphReady = { ...STATE_STUB, packages: LARGE_PACKAGES, edges: [], positions: null };

const CROSSED_NAMES: string[] = ['a', 'b', 'c', 'd', 'e'];

const crossedPackageOf = (name: string): GraphPackage => packageOf(name, `packages/${name}`);

const CROSSED_PACKAGES: GraphPackage[] = CROSSED_NAMES.map(crossedPackageOf);

export const CROSSING_EDGE_STUB: GraphEdge = { source: 'a', target: 'c' };

export const CLEAR_EDGE_STUB: GraphEdge = { source: 'd', target: 'e' };

const A_TOP: Position = { x: 0, y: 0 };

const B_MIDDLE: Position = { x: 0, y: 100 };

const C_BOTTOM: Position = { x: 0, y: 200 };

const D_RIGHT_TOP: Position = { x: 600, y: 0 };

const E_RIGHT_MIDDLE: Position = { x: 600, y: 100 };

/** `a`, `b`, `c` in one column, so the straight `a` → `c` line runs through `b`; `d` → `e` stands clear to the right. */
export const CROSSED_POSITIONS_STUB: Positions = { a: A_TOP, b: B_MIDDLE, c: C_BOTTOM, d: D_RIGHT_TOP, e: E_RIGHT_MIDDLE };

/** `edge`'s straight route between its two ends' centres in the crossed layout, by its edge id. */
const straightRoutesOf = (edge: GraphEdge, start: Position, end: Position): Routes => {
  const route: EdgeRoute = { start, bends: [], end };
  const routes: Routes = { [edgeIdOf(edge)]: route };

  return routes;
};

/** The ELK route of the `d` → `e` edge, which no box move touches. */
export const CLEAR_ROUTES_STUB: Routes = straightRoutesOf(CLEAR_EDGE_STUB, D_RIGHT_TOP, E_RIGHT_MIDDLE);

const CROSSING_ROUTES: Routes = straightRoutesOf(CROSSING_EDGE_STUB, A_TOP, C_BOTTOM);

/** A straight ELK route for each edge of the crossed graph, by edge id. */
export const CROSSED_ROUTES_STUB: Routes = { ...CROSSING_ROUTES, ...CLEAR_ROUTES_STUB };

/** Five packages whose ELK layout has one straight line through a box; no layout cached. */
export const CROSSED_STATE_STUB: GraphReady = {
  ...STATE_STUB,
  packages: CROSSED_PACKAGES,
  edges: [CROSSING_EDGE_STUB, CLEAR_EDGE_STUB],
  positions: null
};
