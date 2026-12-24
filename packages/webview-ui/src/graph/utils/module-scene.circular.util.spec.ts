import { describe, expect, it } from 'vitest';

import type { ModuleLink, ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModuleFocus, ModuleSceneView, ModuleShown } from '../common/module-scene.type.ts';
import { ALL_SHOWN_STUB } from '../test/stubs/module-scene.stub.ts';
import { modulesFoundOf } from '../test/utils/modules-found.spec.util.ts';
import { edgeIdOf } from './edge-id.util.ts';
import { circularIdsOf } from './module-circular.util.ts';
import { moduleSceneOf } from './module-scene.util.ts';
import { moduleTreeOf } from './module-tree.util.ts';

type CardPair = readonly [one: string, other: string];

const PLAIN_VIEW: ModuleSceneView = { expanded: [], shown: ALL_SHOWN_STUB, focus: null };

const NO_TYPES: ModuleShown = { ...ALL_SHOWN_STUB, types: false };

const NO_TESTS: ModuleShown = { ...ALL_SHOWN_STUB, tests: false };

/** The marked ids of the scene, sorted. */
const circularOf = (found: ModulesFound, view: Partial<ModuleSceneView> = {}): string[] => {
  const tree = moduleTreeOf(found.files);
  const scene = moduleSceneOf(tree, found, { ...PLAIN_VIEW, ...view });

  return Array.from(scene.circular).toSorted();
};

/** The ids of the links between two cards, both ways. */
const bothWaysOf = ([one, other]: CardPair): string[] => {
  const there = edgeIdOf({ source: one, target: other });
  const back = edgeIdOf({ source: other, target: one });

  return [there, back];
};

/** The sorted ids of `cards` and of the links both ways between each of `pairs`. */
const markedOf = (cards: string[], pairs: CardPair[]): string[] => {
  const links = pairs.flatMap(bothWaysOf);
  const ids = [...cards, ...links];

  return ids.toSorted();
};

const focusOn = (target: string): ModuleFocus => {
  const focus: ModuleFocus = { target, depth: 1 };

  return focus;
};

describe('FEATURE: circular marks of the module scene', () => {
  describe('GIVEN two files of one folder that import each other', () => {
    const found = modulesFoundOf([
      ['x/a', 'x/b', 's'],
      ['x/b', 'x/a', 's']
    ]);

    it('WHEN the folder is open THEN both files and both links are marked', () => {
      const expected = markedOf(['file:x/a', 'file:x/b'], [['file:x/a', 'file:x/b']]);

      expect(circularOf(found, { expanded: ['x'] })).toStrictEqual(expected);
    });

    it('WHEN the folder is closed THEN its card alone is marked', () => {
      expect(circularOf(found)).toStrictEqual(['dir:x']);
    });
  });

  describe('GIVEN two files of two folders that import each other', () => {
    const found = modulesFoundOf([
      ['x/a', 'y/b', 's'],
      ['y/b', 'x/a', 's']
    ]);

    it('WHEN both folders are closed THEN both cards and both links are marked', () => {
      const expected = markedOf(['dir:x', 'dir:y'], [['dir:x', 'dir:y']]);

      expect(circularOf(found)).toStrictEqual(expected);
    });

    it('WHEN one folder is open THEN its file, the other card and the links between them are marked', () => {
      const expected = markedOf(['file:x/a', 'dir:y'], [['file:x/a', 'dir:y']]);

      expect(circularOf(found, { expanded: ['x'] })).toStrictEqual(expected);
    });
  });

  describe('GIVEN two folders that import each other through four different files', () => {
    it('WHEN the scene is built THEN nothing is marked', () => {
      const found = modulesFoundOf([
        ['x/a', 'y/b', 's'],
        ['y/c', 'x/d', 's']
      ]);

      expect(circularOf(found)).toStrictEqual([]);
    });
  });

  describe('GIVEN two loops with an import from one to the other', () => {
    it('WHEN the scene is built THEN the link between the loops is not marked', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 's'],
        ['c', 'd', 's'],
        ['d', 'c', 's'],
        ['b', 'c', 's']
      ]);
      const cards = ['file:a', 'file:b', 'file:c', 'file:d'];
      const expected = markedOf(cards, [
        ['file:a', 'file:b'],
        ['file:c', 'file:d']
      ]);

      expect(circularOf(found)).toStrictEqual(expected);
    });
  });

  describe('GIVEN a loop whose way back is a type-only import', () => {
    it('WHEN type-only imports are hidden THEN nothing is marked', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 't']
      ]);

      expect(circularOf(found, { shown: NO_TYPES })).toStrictEqual([]);
    });
  });

  describe('GIVEN a file and its test that import each other', () => {
    it('WHEN the test is the focus target with test files hidden THEN nothing is marked', () => {
      const found = modulesFoundOf(
        [
          ['a', 'a.spec', 's'],
          ['a.spec', 'a', 's']
        ],
        ['a.spec']
      );

      expect(circularOf(found, { shown: NO_TESTS, focus: focusOn('file:a.spec') })).toStrictEqual([]);
    });
  });

  describe('GIVEN a focus that hides one file of a loop', () => {
    it('WHEN the scene is built THEN the file still drawn keeps its mark', () => {
      const found = modulesFoundOf([
        ['a', 'b', 's'],
        ['b', 'a', 's'],
        ['a', 'c', 's']
      ]);

      expect(circularOf(found, { focus: focusOn('file:c') })).toStrictEqual(['file:a']);
    });
  });

  describe('GIVEN a folder with one file in a loop and one outside it', () => {
    const found = modulesFoundOf([
      ['x/a', 'b', 's'],
      ['b', 'x/a', 's'],
      ['x/c', 'd', 's']
    ]);

    it('WHEN a focus leaves only the file outside the loop THEN nothing is marked', () => {
      expect(circularOf(found, { focus: focusOn('file:d') })).toStrictEqual([]);
    });

    it('WHEN the folder card stands for the file outside the loop alone THEN it is not marked', () => {
      const drawnOf = new Map([[found.files.indexOf('x/c'), 'dir:x']]);

      expect(circularIdsOf(found, ALL_SHOWN_STUB, drawnOf)).toStrictEqual(new Set());
    });
  });

  describe('GIVEN a file in a loop that also imports another package', () => {
    it('WHEN the scene is built THEN neither the package card nor its link is marked', () => {
      const files = modulesFoundOf([
        ['x/a', 'x/b', 's'],
        ['x/b', 'x/a', 's']
      ]);
      const toPackage: ModuleLink = [0, 0, 1, 0, 0];
      const found: ModulesFound = { ...files, stubs: ['@s/y'], stubLinks: [toPackage] };
      const expected = markedOf(['file:x/a', 'file:x/b'], [['file:x/a', 'file:x/b']]);

      expect(circularOf(found, { expanded: ['x'] })).toStrictEqual(expected);
    });
  });
});
