import { describe, expect, it } from 'vitest';

import { leafEdgesOf, leafLayoutOf } from './leaf-layout.util.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import { COLUMN_ENDS_POSITIONS_STUB, COLUMN_POSITIONS_STUB, EDGE_A_C_STUB } from '../test/stubs/clear-lines.stub.ts';
import { COLUMN_GONE_GRAPH_STUB, EDGE_B_C_STUB, PACKED_GRAPH_STUB } from '../test/stubs/leaf-layout.stub.ts';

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
