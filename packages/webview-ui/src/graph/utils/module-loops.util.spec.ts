import { describe, expect, it } from 'vitest';

import type { ModuleLink, ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import { ALL_SHOWN_STUB, MODULES_FOUND_STUB } from '../test/stubs/module-scene.stub.ts';
import { modulesFoundOf } from '../test/utils/modules-found.spec.util.ts';
import { moduleLoopsOf } from './module-loops.util.ts';

const NO_TYPES: ModuleShown = { ...ALL_SHOWN_STUB, types: false };

const NO_TESTS: ModuleShown = { ...ALL_SHOWN_STUB, tests: false };

const NO_LAZIES: ModuleShown = { ...ALL_SHOWN_STUB, lazies: false };

/** The loop groups as lists of file names, sorted by first name, so the group numbers are free. */
const namesOf = (found: ModulesFound, shown: ModuleShown): string[][] => {
  const loops = moduleLoopsOf(found, shown);
  const numbers = Array.from({ length: loops.count }, (_, group) => group);
  const filesIn = (group: number): string[] => found.files.filter((_, index) => loops.groupOf.get(index) === group);
  const groups = numbers.map(filesIn);

  return groups.toSorted((one, other) => one.join().localeCompare(other.join()));
};

describe('FEATURE: module loops', () => {
  describe('GIVEN two files that import each other', () => {
    it('WHEN both imports are static THEN they are one loop group', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 's']
      ]);

      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'b']]);
    });
  });

  describe('GIVEN a loop whose way back is a type-only import', () => {
    const found = modulesFoundOf([
      ['a', 'b', 's'],
      ['b', 'a', 't']
    ]);

    it('WHEN type-only imports are shown THEN it is a loop', () => {
      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'b']]);
    });

    it('WHEN type-only imports are hidden THEN there is none', () => {
      expect(namesOf(found, NO_TYPES)).toStrictEqual([]);
    });
  });

  describe('GIVEN a loop whose way back is a lazy import', () => {
    it('WHEN lazy imports are hidden THEN there is none', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 'l']
      ]);

      expect(namesOf(found, NO_LAZIES)).toStrictEqual([]);
    });
  });

  describe('GIVEN a loop that is type-only one way and lazy the other', () => {
    const found = modulesFoundOf([
      ['a', 'b', 't'],
      ['b', 'a', 'l']
    ]);

    it('WHEN every kind is shown THEN it is a loop', () => {
      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'b']]);
    });

    it.each([
      ['type-only', NO_TYPES],
      ['lazy', NO_LAZIES]
    ])('WHEN %s imports are hidden THEN there is none', (_, shown) => {
      expect(namesOf(found, shown)).toStrictEqual([]);
    });
  });

  describe('GIVEN a loop of three files that imports a fourth', () => {
    it('WHEN the loops are found THEN the fourth file is in none', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'c', 's'],
        ['c', 'a', 's'],
        ['c', 'd', 's']
      ]);

      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'b', 'c']]);
    });
  });

  describe('GIVEN two loops with an import from one to the other', () => {
    it('WHEN the loops are found THEN they are two groups', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 's'],
        ['c', 'd', 's'],
        ['d', 'c', 's'],
        ['b', 'c', 's']
      ]);

      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([
        ['a', 'b'],
        ['c', 'd']
      ]);
    });
  });

  describe('GIVEN two circles that share files', () => {
    it('WHEN the loops are found THEN they are one group', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'c', 's'],
        ['c', 'b', 's'],
        ['c', 'a', 's']
      ]);

      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'b', 'c']]);
    });
  });

  describe('GIVEN a file and its test that import each other', () => {
    const found = modulesFoundOf(
      [
        ['a', 'a.spec', 's'],
        ['a.spec', 'a', 's']
      ],
      ['a.spec']
    );

    it('WHEN test files are hidden THEN there is no loop', () => {
      expect(namesOf(found, NO_TESTS)).toStrictEqual([]);
    });

    it('WHEN test files are shown THEN it is a loop', () => {
      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([['a', 'a.spec']]);
    });
  });

  describe('GIVEN two folders that import each other through four different files', () => {
    it('WHEN the loops are found THEN there is none', () => {
      const found = modulesFoundOf([
        ['x/a', 'y/b', 's'],
        ['y/c', 'x/d', 's']
      ]);

      expect(namesOf(found, ALL_SHOWN_STUB)).toStrictEqual([]);
    });
  });

  describe('GIVEN a package with no circle', () => {
    it('WHEN the loops are found THEN there is none', () => {
      expect(namesOf(MODULES_FOUND_STUB, ALL_SHOWN_STUB)).toStrictEqual([]);
    });
  });

  describe('GIVEN a chain of 15,000 files closed into one loop', () => {
    it('WHEN the loops are found THEN every file is in one group', () => {
      const size = 15_000;
      const files = Array.from({ length: size }, (_, index) => `f${index}.ts`);
      const fileLinks = files.map((_, index): ModuleLink => [index, (index + 1) % size, 1, 0, 0]);
      const found: ModulesFound = { ...MODULES_FOUND_STUB, files, tests: [], fileLinks };

      const loops = moduleLoopsOf(found, ALL_SHOWN_STUB);

      expect(loops.count).toBe(1);
      expect(loops.groupOf.size).toBe(size);
    });
  });
});
