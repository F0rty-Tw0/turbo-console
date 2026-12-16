import { EXPORT_SVG_MAX, MANIFEST_FILE_MAX, MANIFEST_LINE_MAX, TASK_COUNT_MAX } from '@turbo-console/webview-ui';
import {
  array,
  boolean,
  discriminatedUnion,
  gte,
  int,
  literal,
  lte,
  maxLength,
  minLength,
  nullable,
  number,
  object,
  optional,
  regex,
  string,
  unknown,
  enum as zodEnum
} from 'zod/mini';

import { EXPORT_PNG_MAX, GRAPH_HASH_PATTERN, LAYOUT_MS_MAX, PACKAGE_NAME_MAX, TASK_ID_MAX } from './graph.const.ts';

/** Base64 characters only, with no `data:` prefix. */
const BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;

const packageNameSchema = string().check(maxLength(PACKAGE_NAME_MAX));

const taskIdSchema = string().check(maxLength(TASK_ID_MAX));

const readySchema = object({ type: literal('ready') });

const reloadSchema = object({ type: literal('reload') });

const openDetailsSchema = object({ type: literal('openDetails'), packageName: packageNameSchema });

const explainEdgeSchema = object({ type: literal('explainEdge'), source: packageNameSchema, target: packageNameSchema });

const openManifestSchema = object({
  type: literal('openManifest'),
  packageName: packageNameSchema,
  line: int().check(gte(0), lte(MANIFEST_LINE_MAX))
});

const scanImportsSchema = object({ type: literal('scanImports'), source: packageNameSchema, target: packageNameSchema });

const scanModulesSchema = object({ type: literal('scanModules'), packageName: packageNameSchema });

/** A drawn module end: a file or a non-empty folder path relative to the package dir, or another workspace package. */
const moduleEndSchema = discriminatedUnion('kind', [
  object({ kind: literal('file'), path: string().check(maxLength(MANIFEST_FILE_MAX)) }),
  object({ kind: literal('dir'), path: string().check(minLength(1), maxLength(MANIFEST_FILE_MAX)) }),
  object({ kind: literal('stub'), name: packageNameSchema })
]);

const scanModuleSitesSchema = object({
  type: literal('scanModuleSites'),
  packageName: packageNameSchema,
  from: moduleEndSchema,
  to: nullable(moduleEndSchema)
});

const openImportSchema = object({
  type: literal('openImport'),
  packageName: packageNameSchema,
  file: string().check(maxLength(MANIFEST_FILE_MAX)),
  line: int().check(gte(0), lte(MANIFEST_LINE_MAX))
});

/**
 * `positions` and `routes` pass through unread: zod's `record()` drops an own `__proto__` key, so a package named
 * `__proto__` could never be cached. `parseGraphMessage` checks both records itself.
 */
const positionsSchema = object({
  type: literal('positions'),
  hash: string().check(regex(GRAPH_HASH_PATTERN)),
  positions: unknown(),
  routes: optional(unknown()),
  grouping: zodEnum(['flat', 'folders'])
});

const layoutMsSchema = number().check(gte(0), lte(LAYOUT_MS_MAX));

const layoutDoneSchema = object({ type: literal('layoutDone'), ms: layoutMsSchema, engine: zodEnum(['elk', 'fallback']) });

const exportImageSchema = object({
  type: literal('exportImage'),
  png: string().check(maxLength(EXPORT_PNG_MAX, { abort: true }), regex(BASE64_PATTERN))
});

const exportSvgSchema = object({ type: literal('exportSvg'), svg: string().check(maxLength(EXPORT_SVG_MAX)) });

const runTaskSchema = object({ type: literal('runTask'), taskId: taskIdSchema, noCache: boolean() });

const stopTaskSchema = object({ type: literal('stopTask'), taskId: taskIdSchema });

const shownUmbrellasSchema = object({ type: literal('shownUmbrellas'), ids: array(taskIdSchema).check(maxLength(TASK_COUNT_MAX)) });

const shownTaskPackagesSchema = object({
  type: literal('shownTaskPackages'),
  packageNames: array(packageNameSchema).check(maxLength(TASK_COUNT_MAX))
});

const setViewToggleSchema = object({
  type: literal('setViewToggle'),
  toggle: zodEnum(['scope', 'scripts', 'prediction', 'affected']),
  shown: boolean()
});

/**
 * A message from the graph webview, which is a trust boundary. Unknown keys are stripped; whether a package name or a
 * hash is current is checked by the session against the state built at that moment.
 */
export const graphMessageSchema = discriminatedUnion('type', [
  readySchema,
  reloadSchema,
  openDetailsSchema,
  positionsSchema,
  layoutDoneSchema,
  explainEdgeSchema,
  openManifestSchema,
  scanImportsSchema,
  scanModulesSchema,
  scanModuleSitesSchema,
  openImportSchema,
  exportImageSchema,
  exportSvgSchema,
  runTaskSchema,
  stopTaskSchema,
  shownUmbrellasSchema,
  shownTaskPackagesSchema,
  setViewToggleSchema
]);
