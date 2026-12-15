import type { ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import { clashesOf } from './frame-clashes.util.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { nestedNodesOf, rectOf } from './nested-frames.util.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { FrameRect, NestedNode } from '../common/clear-lines.type.ts';
import { cardOf, compoundOf, placeOf } from '../test/utils/nested-graph.spec.util.ts';

const NO_TITLES: ReadonlyMap<string, number> = new Map();

const A = cardOf('a');

const B = cardOf('b');

const clashCountOf = (children: ElkNode[], positions: Positions, titleWidths: ReadonlyMap<string, number>): number => {
  const graph = compoundOf('root', children);
  const layout = leafLayoutOf(graph, positions);
  const nodes = nestedNodesOf(graph, layout, titleWidths);

  return clashesOf(nodes, layout, layout.x).size;
};

describe('FEATURE: nested frames and their clashes', () => {
  describe('GIVEN two sibling cards', () => {
    it('WHEN they overlap by 2 px in x and y THEN they clash', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(58, 40) };

      const count = clashCountOf([A, B], positions, NO_TITLES);

      expect(count).toBe(1);
    });

    it('WHEN they overlap by 0.5 px in x and y THEN they do not clash', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(59.5, 41.5) };

      const count = clashCountOf([A, B], positions, NO_TITLES);

      expect(count).toBe(0);
    });

    it('WHEN they overlap by 0.5 px in x only THEN they do not clash', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(59.5, 0) };

      const count = clashCountOf([A, B], positions, NO_TITLES);

      expect(count).toBe(0);
    });

    it('WHEN they overlap by 0.5 px in y only THEN they do not clash', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(0, 41.5) };

      const count = clashCountOf([A, B], positions, NO_TITLES);

      expect(count).toBe(0);
    });

    it('WHEN they clash at two different x sets THEN the key is the same', () => {
      const graph = compoundOf('root', [A, B]);
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(50, 0) };
      const layout = leafLayoutOf(graph, positions);
      const nodes = nestedNodesOf(graph, layout, NO_TITLES);
      const before = clashesOf(nodes, layout, layout.x);
      const swapped = Float64Array.from([50, 0]);

      const after = clashesOf(nodes, layout, swapped);

      expect(after).toStrictEqual(before);
    });
  });

  describe('GIVEN a card in a folder', () => {
    const positions: Positions = { a: placeOf(0, 0) };
    const inner = compoundOf('inner', [A]);

    it('WHEN the folder has no other card THEN the card does not clash with its own frame', () => {
      const count = clashCountOf([inner], positions, NO_TITLES);

      expect(count).toBe(0);
    });

    it('WHEN the folder is inside another folder THEN neither frame clashes with the other', () => {
      const outer = compoundOf('outer', [inner]);

      const count = clashCountOf([outer], positions, NO_TITLES);

      expect(count).toBe(0);
    });
  });

  describe('GIVEN a folder of one card at x 0, its frame ending at x 62', () => {
    const left = compoundOf('left', [A]);

    it('WHEN a card outside it starts at x 50 THEN the card clashes with the frame', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(80, 0) };

      const count = clashCountOf([left, B], positions, NO_TITLES);

      expect(count).toBe(1);
    });

    it('WHEN a sibling frame starts at x 48 THEN the two frames clash', () => {
      const right = compoundOf('right', [B]);
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(110, 0) };

      const count = clashCountOf([left, right], positions, NO_TITLES);

      expect(count).toBe(1);
    });

    it('WHEN a card starts at x 90 THEN nothing clashes', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(120, 0) };

      const count = clashCountOf([left, B], positions, NO_TITLES);

      expect(count).toBe(0);
    });

    it('WHEN a card starts at x 90 and a 100 px title widens the frame to x 102 THEN they clash', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(120, 0) };
      const titleWidths = new Map([['left', 100]]);

      const count = clashCountOf([left, B], positions, titleWidths);

      expect(count).toBe(1);
    });
  });

  describe('GIVEN a folder of one card at x 0 with a 300 px title', () => {
    it('WHEN its rectangle is read THEN the title widens it to the right, 32 px of padding on each side', () => {
      const layout = leafLayoutOf(compoundOf('root', [A]), { a: placeOf(0, 0) });
      const card: NestedNode = { kind: 'card', leaf: 0 };
      const folder: NestedNode = { kind: 'folder', id: 'folder', titleWidth: 300, children: [card] };
      const expected: FrameRect = { x0: -62, x1: 302, y0: -53, y1: 53 };

      const rect = rectOf(folder, layout, layout.x);

      expect(rect).toStrictEqual(expected);
    });
  });

  describe('GIVEN a folder without a placed card beside a placed one, and no title widths', () => {
    it('WHEN the nodes are built THEN only the placed folder is there, with title width 0', () => {
      const gone = compoundOf('gone', [B]);
      const kept = compoundOf('kept', [A]);
      const graph = compoundOf('root', [gone, kept]);
      const layout = leafLayoutOf(graph, { a: placeOf(0, 0) });
      const card: NestedNode = { kind: 'card', leaf: 0 };
      const folder: NestedNode = { kind: 'folder', id: 'kept', titleWidth: 0, children: [card] };

      const nodes = nestedNodesOf(graph, layout, NO_TITLES);

      expect(nodes).toStrictEqual([folder]);
    });
  });
});
