import type { ModuleLink, ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModuleLoops } from '../common/module-loops.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import { shownCountOf } from './module-focus.util.ts';

/** The files one import away from each file, by file index; a file with none is absent. */
type NextFiles = ReadonlyMap<number, number[]>;

/** A file on the search stack: first to be visited, then, once every file it reaches is done, to be listed. */
type SearchStep = {
  readonly file: number;
  readonly isVisited: boolean;
};

const NO_FILES: number[] = [];

/** The file links that count towards a loop: an import of a shown kind, and no test file at either end unless tests are shown. */
export const countedLinksOf = (found: ModulesFound, shown: ModuleShown): ModuleLink[] => {
  const hiddenTests = shown.tests ? NO_FILES : found.tests;
  const hidden = new Set(hiddenTests);
  const isCounted = (link: ModuleLink): boolean => {
    const [from, to] = link;
    const isHidden = hidden.has(from) || hidden.has(to);

    return !isHidden && shownCountOf(link, shown) > 0;
  };

  return found.fileLinks.filter(isCounted);
};

const nextFilesOf = (links: ModuleLink[], fromAt: 0 | 1, toAt: 0 | 1): NextFiles => {
  const files = new Map<number, number[]>();

  for (const link of links) {
    const from = link[fromAt];
    const next = files.get(from) ?? [];

    next.push(link[toAt]);
    files.set(from, next);
  }

  return files;
};

/** Every file `start` reaches that `done` lacks, each after the files it reaches, then `start`; all are added to `done`. */
const finishedFrom = (start: number, next: NextFiles, done: Set<number>): number[] => {
  const finished: number[] = [];
  const stack: SearchStep[] = [{ file: start, isVisited: false }];

  for (let step = stack.pop(); step !== undefined; step = stack.pop()) {
    const { file, isVisited } = step;
    const isDone = done.has(file);

    if (isVisited) finished.push(file);

    if (isDone) continue;

    done.add(file);
    stack.push({ file, isVisited: true });

    const targets = next.get(file) ?? NO_FILES;

    for (const target of targets) stack.push({ file: target, isVisited: false });
  }

  return finished;
};

/**
 * The loop groups among the files `shown` lets through: the strongly connected components of two or more files, by Kosaraju's
 * two searches. Linear in files plus links, and without recursion, so a long import chain cannot overflow the stack.
 */
export const moduleLoopsOf = (found: ModulesFound, shown: ModuleShown): ModuleLoops => {
  const links = countedLinksOf(found, shown);
  const imports = nextFilesOf(links, 0, 1);
  const importers = nextFilesOf(links, 1, 0);
  const finished = new Set<number>();
  const starts = Array.from(imports.keys());
  const order = starts.flatMap((start) => finishedFrom(start, imports, finished));
  const grouped = new Set<number>();
  const groupOf = new Map<number, number>();
  let count = 0;

  for (const start of order.toReversed()) {
    const group = finishedFrom(start, importers, grouped);

    if (group.length < 2) continue;

    for (const file of group) groupOf.set(file, count);

    count += 1;
  }

  const loops: ModuleLoops = { groupOf, count };

  return loops;
};
