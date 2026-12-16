/** The modules bar, by the id spec §7.4 names. */
export const MODULES_BAR = '#graph-modules-bar';

/** The module Controls panel, which holds the View boxes, Expand all and Reset view (spec §6.2). */
export const MODULE_CONTROLS = '#graph-module-controls';

export const BACK_LABEL = 'Back';

export const REFRESH_LABEL = 'Refresh';

export const EXPAND_ALL_LABEL = 'Expand all';

export const RESET_VIEW_LABEL = 'Reset view';

export const SHOW_MODULES_LABEL = 'Show modules';

export const RETRY_LABEL = 'Retry';

export const TYPES_LABEL = 'Type-only imports';

export const TESTS_LABEL = 'Test files';

export const LAZIES_LABEL = 'Dynamic/require';

export const LIMIT_FILES_TEXT =
  'Partial: the scan stopped at the file limit. Files past it are not shown, and imports of them count as unresolved.';

export const LIMIT_TIME_TEXT = 'Partial: the scan ran out of time. Some files are shown without their imports.';

/** The D9 view of `MODULES_APP_STUB`: the root box, `src` open, `views` and `model` collapsed, `index.ts` and the `lib` stub. */
export const D9_IDS = ['dir:', 'dir:src', 'dir:src/model', 'dir:src/views', 'file:index.ts', 'pkg:lib'];

/** The D9 edges, `<source>→<target> <line style>`: `views` → `model` merges a type and a lazy import, so lazy wins and it is dotted; `views`' own links are self-pairs. */
export const D9_EDGES = ['dir:src/views→dir:src/model dotted', 'dir:src/views→pkg:lib solid', 'file:index.ts→dir:src/views solid'];

const TEST_FILE_ID = 'file:src/views/main.spec.ts';

const TEST_FILE_EDGE = 'file:src/views/main.spec.ts→file:src/views/main.ts solid';

/** The D9 view with `views` expanded into its two files, its test file hidden as Test files starts unchecked. */
export const VIEWS_IDS = [...D9_IDS, 'file:src/views/main.ts', 'file:src/views/panel.ts'];

export const VIEWS_EDGES = [
  'file:index.ts→file:src/views/main.ts solid',
  'file:src/views/main.ts→dir:src/model dashed',
  'file:src/views/main.ts→file:src/views/panel.ts solid',
  'file:src/views/panel.ts→dir:src/model dotted',
  'file:src/views/panel.ts→pkg:lib solid'
];

/** `views` expanded with Test files checked: its three files, the test file's link with them. */
export const VIEWS_TESTS_IDS = [...VIEWS_IDS, TEST_FILE_ID];

export const VIEWS_TESTS_EDGES = [...VIEWS_EDGES, TEST_FILE_EDGE];

/** Every folder of `MODULES_APP_STUB` open, its test file hidden. */
export const ALL_OPEN_IDS = [...VIEWS_IDS, 'dir:src/model/util', 'file:src/model/util/math.ts', 'file:src/model/util/text.ts'];

/** The src folder of `MODULES_DENSE_STUB`. */
export const DENSE_SRC_ID = 'dir:src';

/** The src/graph folder of `MODULES_DENSE_STUB`. */
export const DENSE_GRAPH_ID = 'dir:src/graph';

const DENSE_SRC_CARD_IDS = ['file:src/main.ts', 'dir:src/bridge', 'dir:src/details', 'dir:src/shared', 'dir:src/styles'];

const DENSE_GRAPH_CARD_IDS = [
  'file:src/graph/graph.ts',
  'dir:src/graph/common',
  'dir:src/graph/data-access',
  'dir:src/graph/domain-logic',
  'dir:src/graph/feature',
  'dir:src/graph/test',
  'dir:src/graph/ui',
  'dir:src/graph/utils'
];

/** The first view of `MODULES_DENSE_STUB`: under D9 only the root opens, as src holds main.ts directly. */
export const DENSE_D9_IDS = ['dir:', DENSE_SRC_ID, 'file:index.ts', 'pkg:lib'];

/** With src open, src/graph is one card among src's. */
export const DENSE_SRC_OPEN_IDS = [...DENSE_D9_IDS, ...DENSE_SRC_CARD_IDS, DENSE_GRAPH_ID];

/** The cards drawn with src and src/graph open; those two and the root are boxes round them. */
export const DENSE_CARD_IDS = ['file:index.ts', ...DENSE_SRC_CARD_IDS, ...DENSE_GRAPH_CARD_IDS, 'pkg:lib'];

/** Every node drawn with src and src/graph open. */
export const DENSE_GRAPH_OPEN_IDS = ['dir:', DENSE_SRC_ID, DENSE_GRAPH_ID, ...DENSE_CARD_IDS];

/** The import counts drawn with src and src/graph open, sorted: 12 of the 33 links stand for more than one import. */
export const DENSE_GRAPH_OPEN_COUNTS = ['2', '2', '2', '2', '2', '2', '2', '2', '3', '3', '3', '3'];
