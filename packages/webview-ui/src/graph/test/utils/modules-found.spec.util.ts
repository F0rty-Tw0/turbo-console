import type { ModuleLink, ModulesFound } from '../../../bridge/common/graph-modules.type.ts';
import type { ImportKind, ImportRow } from '../common/modules-found.type.ts';
import { MODULES_FOUND_STUB } from '../stubs/module-scene.stub.ts';

type ImportCounts = readonly [statics: number, types: number, lazies: number];

const COUNTS_OF: Record<ImportKind, ImportCounts> = { s: [1, 0, 0], t: [0, 1, 0], l: [0, 0, 1] };

const endsOf = (row: ImportRow): string[] => [row[0], row[1]];

/** A payload with one file per name in `rows` and one link per row; `tests` names its test files, and it has no stubs. */
export const modulesFoundOf = (rows: ImportRow[], tests: string[] = []): ModulesFound => {
  const names = new Set(rows.flatMap(endsOf));
  const files = Array.from(names).toSorted();
  const linkOf = ([from, to, kind]: ImportRow): ModuleLink => [files.indexOf(from), files.indexOf(to), ...COUNTS_OF[kind]];
  const fileLinks = rows.map(linkOf);
  const testIndexes = tests.map((name) => files.indexOf(name));
  const found: ModulesFound = { ...MODULES_FOUND_STUB, files, tests: testIndexes, stubs: [], fileLinks, stubLinks: [] };

  return found;
};
