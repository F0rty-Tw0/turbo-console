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

const NO_TYPES: ModuleShown = { ...ALL_SHOWN_STUB, types: false };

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

    it('WHEN another payload is read THEN its own loops come back', () => {
      loopsOf(LOOP_FOUND, ALL_SHOWN_STUB);

      expect(loopsOf(MODULES_FOUND_STUB, ALL_SHOWN_STUB).count).toBe(0);
    });
  });
});
