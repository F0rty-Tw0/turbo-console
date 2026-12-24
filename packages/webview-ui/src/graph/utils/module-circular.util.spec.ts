import { describe, expect, it } from 'vitest';

import type { ModuleLoops } from '../common/module-loops.type.ts';
import { ALL_SHOWN_STUB } from '../test/stubs/module-scene.stub.ts';
import { modulesFoundOf } from '../test/utils/modules-found.spec.util.ts';
import { edgeIdOf } from './edge-id.util.ts';
import { circularIdsOf, markedClassesOf } from './module-circular.util.ts';

const NO_LOOPS: ModuleLoops = { groupOf: new Map(), count: 0 };

/** Files 0 `b`, 1 `d`, 2 `x/a`, 3 `x/c`: `b` and `x/a` import each other, `x/c` imports `d`. */
const FOUND = modulesFoundOf([
  ['x/a', 'b', 's'],
  ['b', 'x/a', 's'],
  ['x/c', 'd', 's']
]);

const ONE_LOOP: ModuleLoops = {
  groupOf: new Map([
    [0, 0],
    [2, 0]
  ]),
  count: 1
};

describe('FEATURE: circular marks', () => {
  describe('GIVEN a folder with one file in a loop and one outside it', () => {
    it('WHEN the folder card stands for both files THEN it, the loop partner and the links between them are marked', () => {
      const drawnOf = new Map([
        [0, 'file:b'],
        [2, 'dir:x'],
        [3, 'dir:x']
      ]);
      const there = edgeIdOf({ source: 'dir:x', target: 'file:b' });
      const back = edgeIdOf({ source: 'file:b', target: 'dir:x' });

      expect(circularIdsOf(FOUND, ALL_SHOWN_STUB, drawnOf, ONE_LOOP)).toStrictEqual(new Set(['file:b', 'dir:x', there, back]));
    });

    it('WHEN the folder card stands for the file outside the loop alone THEN it is not marked', () => {
      const drawnOf = new Map([[3, 'dir:x']]);

      expect(circularIdsOf(FOUND, ALL_SHOWN_STUB, drawnOf, ONE_LOOP)).toStrictEqual(new Set());
    });
  });

  describe('GIVEN a package with no loop', () => {
    it('WHEN the marks are read THEN there is none', () => {
      const drawnOf = new Map([[0, 'file:b']]);

      expect(circularIdsOf(FOUND, ALL_SHOWN_STUB, drawnOf, NO_LOOPS)).toStrictEqual(new Set());
    });
  });

  describe('GIVEN the classes of a card or link', () => {
    it('WHEN it is part of a circular import THEN the mark joins them', () => {
      expect(markedClassesOf('module-link module-type', true)).toBe('module-link module-type module-circular');
    });

    it('WHEN it is not THEN they stay as they are', () => {
      expect(markedClassesOf('module-link module-type', false)).toBe('module-link module-type');
    });
  });
});
