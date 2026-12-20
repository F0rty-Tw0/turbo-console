import { describe, expect, it } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import {
  COLUMN_ENDS_POSITIONS_STUB,
  COLUMN_GRAPH_STUB,
  COLUMN_POSITIONS_STUB,
  EDGE_A_C_STUB
} from '../test/stubs/clear-lines.stub.ts';
import { COLUMN_GONE_GRAPH_STUB, EDGE_B_C_STUB, PACKED_GRAPH_STUB } from '../test/stubs/leaf-layout.stub.ts';
import { placeOf } from '../test/utils/nested-graph.spec.util.ts';
import { leafEdgesOf, leafLayoutOf, movedPositionsOf, widthCapOf, widthOf } from './leaf-layout.util.ts';

/** The centre of an id the layout holds no leaf for. */
const OTHER: Position = { x: 7, y: 8 };

const folderIdOf = (layout: LeafLayout, id: string): string | undefined => {
  const index = layout.ids.indexOf(id);
  const folder = layout.folder[index] ?? -1;

  return layout.folderIds[folder];
};

describe('FEATURE: the placed leaves of a graph, by leaf index', () => {
  describe('GIVEN three leaves in a column a, b, c, an edge a→c and an edge to a leaf with no box', () => {
    it('WHEN laid out THEN only the edge between two placed leaves is kept', () => {
      const layout = leafLayoutOf(COLUMN_GONE_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      expect([...layout.sources, ...layout.targets]).toStrictEqual([0, 2]);
    });

    it('WHEN a leaf has no centre THEN it is left out', () => {
      const layout = leafLayoutOf(COLUMN_GONE_GRAPH_STUB, COLUMN_ENDS_POSITIONS_STUB);

      expect(layout.ids).toStrictEqual(['a', 'c']);
    });
  });

  describe('GIVEN the column a, b, c of 100 px leaves and the x set 0, 300, 40', () => {
    const layout = leafLayoutOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB);
    const xs = Float64Array.from([0, 300, 40]);

    it('WHEN its width is read THEN it runs from the left edge of a to the right edge of b', () => {
      const width = widthOf(layout, xs);

      expect(width).toBe(400);
    });

    it('WHEN the positions are moved THEN each leaf takes its x and keeps its y, and an id with no leaf stays', () => {
      const positions: Positions = { ...COLUMN_POSITIONS_STUB, other: OTHER };
      const expected: Positions = { a: placeOf(0, 20), b: placeOf(300, 100), c: placeOf(40, 180), other: OTHER };

      const moved = movedPositionsOf(positions, layout, xs);

      expect(moved).toStrictEqual(expected);
    });
  });

  describe.each([
    { title: 'a narrow input, 100 px wide', width: 100, cap: 500 },
    { title: 'a wide input, 1,000 px wide', width: 1000, cap: 2000 }
  ])('GIVEN $title', ({ width, cap }) => {
    it(`WHEN its width cap is read THEN it is ${cap} px`, () => {
      const widthCap = widthCapOf(width);

      expect(widthCap).toBe(cap);
    });
  });

  describe('GIVEN a packed input: two wrappers holding the edges, the root edges empty', () => {
    it('WHEN its edges are read THEN the edges inside both wrappers are found', () => {
      const edges = leafEdgesOf(PACKED_GRAPH_STUB);

      expect(edges).toStrictEqual([EDGE_A_C_STUB, EDGE_B_C_STUB]);
    });

    it('WHEN a leaf under wrapper → folder → leaf is laid out THEN its folder is the folder', () => {
      const layout = leafLayoutOf(PACKED_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      const folderId = folderIdOf(layout, 'b');

      expect(folderId).toBe('packages');
    });

    it('WHEN a leaf right under a wrapper is laid out THEN it has no folder', () => {
      const layout = leafLayoutOf(PACKED_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      const folderId = folderIdOf(layout, 'c');

      expect(folderId).toBeUndefined();
    });
  });
});
