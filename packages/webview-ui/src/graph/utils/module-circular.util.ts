import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import { MODULE_CIRCULAR_CLASS } from '../common/graph-module.const.ts';
import type { ModuleLoops } from '../common/module-loops.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import { edgeIdOf } from './edge-id.util.ts';
import { countedLinksOf } from './module-loops.util.ts';

/**
 * The ids to mark: each card that draws a circular file, its own or its closed folder's, and each link that carries an import
 * between two files of one group of `loops`. An import inside one closed folder has no link of its own.
 */
export const circularIdsOf = (
  found: ModulesFound,
  shown: ModuleShown,
  drawnOf: ReadonlyMap<number, string>,
  loops: ModuleLoops
): ReadonlySet<string> => {
  const { groupOf } = loops;
  const ids = new Set<string>();

  if (loops.count === 0) return ids;

  for (const file of groupOf.keys()) {
    const id = drawnOf.get(file);

    if (id !== undefined) ids.add(id);
  }

  for (const [from, to] of countedLinksOf(found, shown)) {
    const fromGroup = groupOf.get(from);
    const toGroup = groupOf.get(to);
    const isInLoop = fromGroup !== undefined && fromGroup === toGroup;
    const source = drawnOf.get(from);
    const target = drawnOf.get(to);

    if (!isInLoop || source === undefined || target === undefined) continue;

    if (source !== target) ids.add(edgeIdOf({ source, target }));
  }

  return ids;
};

/** The element classes of a card or link, with the mark's class when it is part of a circular import. */
export const markedClassesOf = (classes: string, isCircular: boolean): string => {
  if (!isCircular) return classes;

  return `${classes} ${MODULE_CIRCULAR_CLASS}`;
};
