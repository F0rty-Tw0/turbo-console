import type { ModuleLoops } from '../common/module-loops.type.ts';
import { pluralOf } from './plural.util.ts';

/** The bar's circular imports text: how many loop groups there are and how many files they hold together. */
export const loopsTextOf = (loops: ModuleLoops): string => {
  if (loops.count === 0) return 'No circular imports';

  const imports = pluralOf(loops.count, 'circular import', 'circular imports');

  return `${imports} in ${loops.groupOf.size} files`;
};
