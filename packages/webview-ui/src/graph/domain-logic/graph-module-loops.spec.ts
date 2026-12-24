import { beforeEach, describe, expect, it } from 'vitest';

import type { ModuleLoopsOf } from '../common/module-loops.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import { ALL_SHOWN_STUB, MODULES_FOUND_STUB } from '../test/stubs/module-scene.stub.ts';
import { modulesFoundOf } from '../test/utils/modules-found.spec.util.ts';
import { loopsReaderOf } from './graph-module-loops.ts';

/** Two files whose only loop needs the type-only import back. */
const LOOP_FOUND = modulesFoundOf([
  ['a', 'b', 's'],
  ['b', 'a', 't']
]);

/** A file and its test that import each other. */
const TEST_LOOP_FOUND = modulesFoundOf(
  [
    ['a', 'a.spec', 's'],
    ['a.spec', 'a', 's']
  ],
  ['a.spec']
);

/** Two files whose only loop needs the lazy import back. */
const LAZY_LOOP_FOUND = modulesFoundOf([
  ['a', 'b', 's'],
  ['b', 'a', 'l']
]);

const NO_TYPES: ModuleShown = { ...ALL_SHOWN_STUB, types: false };

const NO_TESTS: ModuleShown = { ...ALL_SHOWN_STUB, tests: false };

const NO_LAZIES: ModuleShown = { ...ALL_SHOWN_STUB, lazies: false };

describe('FEATURE: loopsReaderOf', () => {
  let loopsOf: ModuleLoopsOf;

  beforeEach(() => {
    loopsOf = loopsReaderOf();
  });

  describe('GIVEN the loops of a payload read once', () => {
    it('WHEN they are read again for equal shown kinds THEN the same result comes back, not a new search', () => {
      const first = loopsOf(LOOP_FOUND, ALL_SHOWN_STUB);
      const again = loopsOf(LOOP_FOUND, { ...ALL_SHOWN_STUB });

      expect(first.count).toBe(1);
      expect(again).toBe(first);
    });

    it('WHEN other kinds are shown THEN their own loops come back, and the first ones after them', () => {
      const first = loopsOf(LOOP_FOUND, ALL_SHOWN_STUB);
      const withoutTypes = loopsOf(LOOP_FOUND, NO_TYPES);

      expect(withoutTypes.count).toBe(0);
      expect(loopsOf(LOOP_FOUND, ALL_SHOWN_STUB)).toBe(first);
    });

    it.each([
      ['test files', TEST_LOOP_FOUND, NO_TESTS],
      ['lazy imports', LAZY_LOOP_FOUND, NO_LAZIES]
    ])('WHEN the loop needs %s and they are hidden THEN no loop comes back', (_, found, shown) => {
      const all = loopsOf(found, ALL_SHOWN_STUB);
      const without = loopsOf(found, shown);

      expect([all.count, without.count]).toStrictEqual([1, 0]);
    });

    it('WHEN another payload is read THEN its own loops come back', () => {
      loopsOf(LOOP_FOUND, ALL_SHOWN_STUB);

      expect(loopsOf(MODULES_FOUND_STUB, ALL_SHOWN_STUB).count).toBe(0);
    });
  });
});
