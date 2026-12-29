import { describe, expect, it } from 'vitest';

import type { ModuleLoops } from '../common/module-loops.type.ts';
import { loopsTextOf } from './module-loops-text.util.ts';

/** One loop group per size, in order. */
const loopsOf = (sizes: number[]): ModuleLoops => {
  const groups = sizes.flatMap((size, group) => Array.from({ length: size }, () => group));
  const loops: ModuleLoops = { groupOf: new Map(groups.entries()), count: sizes.length };

  return loops;
};

describe('FEATURE: circular imports text', () => {
  describe('GIVEN a package', () => {
    it.each([
      ['no loop', [], 'No circular imports'],
      ['one loop of 2 files', [2], '1 circular import in 2 files'],
      ['loops of 2 and 3 files', [2, 3], '2 circular imports in 5 files'],
      ['one loop of 1,200 files', [1200], '1 circular import in 1200 files']
    ])('WHEN it has %s THEN the text says so', (_, sizes, text) => {
      expect(loopsTextOf(loopsOf(sizes))).toBe(text);
    });
  });
});
