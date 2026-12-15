import { describe, expect, it } from 'vitest';

import { nodeAt } from './graph-geometry.spec.util.ts';
import { moduleOverlapsOf } from './graph-module-overlaps.spec.util.ts';
import type { ProbeNode } from '../../../src/graph/common/graph-probe.type.ts';

/** A 60 × 32 px card inside `src`, at x 0-60. */
const A: ProbeNode = nodeAt('file:src/a.ts', 30, 16);

/** The open `src` round a.ts alone, its frame at x -32-92. */
const SRC: ProbeNode = nodeAt('dir:src', 30, 16);

const ROOT_AT_CARD_SIZE: ProbeNode = nodeAt('dir:', 30, 16);

/** The root round `src`, its frame at x -64-124. */
const ROOT: ProbeNode = { ...ROOT_AT_CARD_SIZE, width: 124, height: 96 };

describe('FEATURE: overlaps of drawn module cards and folder frames', () => {
  describe.each([
    { title: 'a card, its folder and the root', nodes: [ROOT, SRC, A], cards: [A.id], faults: [] },
    {
      title: 'two cards on each other',
      nodes: [A, nodeAt('file:src/b.ts', 80, 16)],
      cards: [A.id, 'file:src/b.ts'],
      faults: ['file:src/a.ts on file:src/b.ts']
    },
    {
      title: 'a card of the root on the padding of the src frame',
      nodes: [SRC, nodeAt('file:index.ts', 110, 16)],
      cards: ['file:index.ts'],
      faults: ['dir:src on file:index.ts']
    },
    { title: 'a card right of the src frame', nodes: [SRC, nodeAt('file:index.ts', 130, 16)], cards: ['file:index.ts'], faults: [] },
    {
      title: 'two sibling folders whose paddings meet, one path the start of the other',
      nodes: [SRC, nodeAt('dir:src-gen', 150, 16)],
      cards: [],
      faults: ['dir:src on dir:src-gen']
    },
    { title: 'a stub on the root frame', nodes: [ROOT, nodeAt('pkg:lib', 150, 16)], cards: ['pkg:lib'], faults: ['dir: on pkg:lib'] }
  ])('GIVEN $title', ({ nodes, cards, faults }): void => {
    it(`WHEN the overlaps are listed THEN it returns ${JSON.stringify(faults)}`, (): void => {
      const listed = moduleOverlapsOf(nodes, cards, 1);

      expect(listed).toStrictEqual(faults);
    });
  });
});
