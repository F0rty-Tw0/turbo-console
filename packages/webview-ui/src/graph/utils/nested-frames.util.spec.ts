import { describe, expect, it } from 'vitest';

import type { FrameRect, NestedNode } from '../common/clear-lines.type.ts';
import { compoundNodeOf } from '../test/utils/elk-pack.spec.util.ts';
import { cardOf, placeOf } from '../test/utils/nested-graph.spec.util.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { nestedNodesOf, rectOf } from './nested-frames.util.ts';

const NO_TITLES: ReadonlyMap<string, number> = new Map();

const A = cardOf('a');

const B = cardOf('b');

describe('FEATURE: nested cards and folder frames', () => {
  describe('GIVEN a folder of one card at x 0 with a 300 px title', () => {
    it('WHEN its rectangle is read THEN the title widens it to the right, 32 px of padding on each side', () => {
      const layout = leafLayoutOf(compoundNodeOf('root', [A]), { a: placeOf(0, 0) });
      const card: NestedNode = { kind: 'card', leaf: 0 };
      const folder: NestedNode = { kind: 'folder', id: 'folder', titleWidth: 300, children: [card] };
      const expected: FrameRect = { x0: -62, x1: 302, y0: -53, y1: 53 };

      const rect = rectOf(folder, layout, layout.x);

      expect(rect).toStrictEqual(expected);
    });
  });

  describe('GIVEN a folder without a placed card beside a placed one, and no title widths', () => {
    it('WHEN the nodes are built THEN only the placed folder is there, with title width 0', () => {
      const gone = compoundNodeOf('gone', [B]);
      const kept = compoundNodeOf('kept', [A]);
      const graph = compoundNodeOf('root', [gone, kept]);
      const layout = leafLayoutOf(graph, { a: placeOf(0, 0) });
      const card: NestedNode = { kind: 'card', leaf: 0 };
      const folder: NestedNode = { kind: 'folder', id: 'kept', titleWidth: 0, children: [card] };

      const nodes = nestedNodesOf(graph, layout, NO_TITLES);

      expect(nodes).toStrictEqual([folder]);
    });
  });
});
