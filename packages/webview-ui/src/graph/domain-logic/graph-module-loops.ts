import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModuleLoops, ModuleLoopsOf } from '../common/module-loops.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import { moduleLoopsOf } from '../utils/module-loops.util.ts';

/**
 * `moduleLoopsOf` that searches each payload once per set of shown kinds: the search takes about 100 ms on the largest
 * payload, and the scene and the bar both read it on every draw, a folder toggle included. A payload's results go with it.
 */
export const loopsReaderOf = (): ModuleLoopsOf => {
  const read = new WeakMap<ModulesFound, Map<string, ModuleLoops>>();
  const loopsOf = (found: ModulesFound, shown: ModuleShown): ModuleLoops => {
    const kinds = JSON.stringify([shown.types, shown.tests, shown.lazies]);
    const known = read.get(found) ?? new Map<string, ModuleLoops>();
    const loops = known.get(kinds) ?? moduleLoopsOf(found, shown);

    known.set(kinds, loops);
    read.set(found, known);

    return loops;
  };

  return loopsOf;
};
