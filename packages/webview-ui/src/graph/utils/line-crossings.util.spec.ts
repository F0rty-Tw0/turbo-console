import { describe, expect, it } from 'vitest';

import { COLUMN_POSITIONS_STUB, MARGIN_CLEAR_POSITIONS_STUB } from '../test/stubs/clear-lines.stub.ts';
import { COLUMN_GONE_GRAPH_STUB } from '../test/stubs/leaf-layout.stub.ts';
import { leafLayoutOf } from './leaf-layout.util.ts';
import { crossingsByLeafOf, crossingsOf } from './line-crossings.util.ts';

describe('FEATURE: straight lines through leaf boxes, by leaf index', () => {
  describe('GIVEN three leaves in a column a, b, c, an edge a→c and an edge to a leaf with no box', () => {
    it('WHEN counted with a 12 px margin THEN the line crosses b once', () => {
      const layout = leafLayoutOf(COLUMN_GONE_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      const crossings = crossingsOf(layout, layout.x, 12);

      expect(crossings).toBe(1);
    });

    it('WHEN counted by leaf THEN only b is crossed, the ends never', () => {
      const layout = leafLayoutOf(COLUMN_GONE_GRAPH_STUB, COLUMN_POSITIONS_STUB);

      const crossings = crossingsByLeafOf(layout, layout.x, 12);

      expect([...crossings]).toStrictEqual([0, 1, 0]);
    });

    it('WHEN b sits 1 px beyond the margin and is counted THEN the line crosses nothing', () => {
      const layout = leafLayoutOf(COLUMN_GONE_GRAPH_STUB, MARGIN_CLEAR_POSITIONS_STUB);

      const crossings = crossingsOf(layout, layout.x, 12);

      expect(crossings).toBe(0);
    });
  });
});
