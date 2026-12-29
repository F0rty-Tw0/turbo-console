import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModuleShown } from './module-scene.type.ts';

/**
 * The files that import each other in a circle. `groupOf` maps a circular file's index in `found.files` to the number of its
 * loop group, 0 to `count - 1`; two files share a group when each reaches the other. A file in no loop is absent.
 */
export type ModuleLoops = {
  readonly groupOf: ReadonlyMap<number, number>;
  readonly count: number;
};

/** Reads the loops of a payload among the kinds `shown` lets through. */
export type ModuleLoopsOf = (found: ModulesFound, shown: ModuleShown) => ModuleLoops;
