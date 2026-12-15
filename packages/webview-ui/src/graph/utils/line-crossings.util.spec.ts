import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import { crossingsOf, leafEdgesOf, leafLayoutOf } from './line-crossings.util.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import { WRAPPER_ID_PREFIX } from '../common/graph.const.ts';

const LEAF_A: ElkNode = { id: 'a', width: 100, height: 40 };

const LEAF_B: ElkNode = { id: 'b', width: 100, height: 40 };

const LEAF_C: ElkNode = { id: 'c', width: 100, height: 40 };

const EDGE_A_C: ElkEdge = { id: 'a->c', sources: ['a'], targets: ['c'] };

const EDGE_A_GONE: ElkEdge = { id: 'a->gone', sources: ['a'], targets: ['gone'] };

const EDGE_B_C: ElkEdge = { id: 'b->c', sources: ['b'], targets: ['c'] };

const COLUMN_GRAPH: ElkNode = { id: 'root', children: [LEAF_A, LEAF_B, LEAF_C], edges: [EDGE_A_C, EDGE_A_GONE] };

const TOP: Position = { x: 50, y: 20 };

const MIDDLE: Position = { x: 50, y: 100 };

const MIDDLE_CLEAR: Position = { x: 50 + 50 + 12 + 1, y: 100 };

const BOTTOM: Position = { x: 50, y: 180 };

const COLUMN_POSITIONS: Positions = { a: TOP, b: MIDDLE, c: BOTTOM };

const CLEAR_POSITIONS: Positions = { a: TOP, b: MIDDLE_CLEAR, c: BOTTOM };

const FOLDER: ElkNode = { id: 'packages', children: [LEAF_A, LEAF_B] };

const FIRST_WRAPPER: ElkNode = { id: `${WRAPPER_ID_PREFIX}0`, children: [FOLDER], edges: [EDGE_A_C] };

const SECOND_WRAPPER: ElkNode = { id: `${WRAPPER_ID_PREFIX}1`, children: [LEAF_C], edges: [EDGE_B_C] };

const PACKED_GRAPH: ElkNode = { id: 'root', children: [FIRST_WRAPPER, SECOND_WRAPPER], edges: [] };

const folderIdOf = (layout: LeafLayout, id: string): string | undefined => {
  const index = layout.ids.indexOf(id);
  const folder = layout.folder[index] ?? -1;

  return layout.folderIds[folder];
};

describe('FEATURE: straight lines through leaf boxes, by leaf index', () => {
  describe('GIVEN three leaves in a column a, b, c, an edge a→c and an edge to a leaf with no box', () => {
    it('WHEN counted with a 12 px margin THEN the line crosses b once', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH, COLUMN_POSITIONS);

      const crossings = crossingsOf(layout, layout.x, 12);

      expect(crossings).toBe(1);
    });

    it('WHEN b sits 1 px beyond the margin and is counted THEN the line crosses nothing', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH, CLEAR_POSITIONS);

      const crossings = crossingsOf(layout, layout.x, 12);

      expect(crossings).toBe(0);
    });

    it('WHEN laid out THEN only the edge between two placed leaves is kept', () => {
      const layout = leafLayoutOf(COLUMN_GRAPH, COLUMN_POSITIONS);

      expect([...layout.sources, ...layout.targets]).toStrictEqual([0, 2]);
    });

    it('WHEN a leaf has no centre THEN it is left out', () => {
      const positions: Positions = { a: TOP, c: BOTTOM };

      const layout = leafLayoutOf(COLUMN_GRAPH, positions);

      expect(layout.ids).toStrictEqual(['a', 'c']);
    });
  });

  describe('GIVEN a packed input: two wrappers holding the edges, the root edges empty', () => {
    it('WHEN its edges are read THEN the edges inside both wrappers are found', () => {
      const edges = leafEdgesOf(PACKED_GRAPH);

      expect(edges).toStrictEqual([EDGE_A_C, EDGE_B_C]);
    });

    it('WHEN a leaf under wrapper → folder → leaf is laid out THEN its folder is the folder', () => {
      const layout = leafLayoutOf(PACKED_GRAPH, COLUMN_POSITIONS);

      expect(folderIdOf(layout, 'b')).toBe('packages');
    });

    it('WHEN a leaf right under a wrapper is laid out THEN it has no folder', () => {
      const layout = leafLayoutOf(PACKED_GRAPH, COLUMN_POSITIONS);

      expect(folderIdOf(layout, 'c')).toBeUndefined();
    });
  });
});
