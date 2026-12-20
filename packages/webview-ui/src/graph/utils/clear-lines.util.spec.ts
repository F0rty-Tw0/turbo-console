import { assert, beforeAll, describe, expect, it } from 'vitest';

import type { Cleared } from '../test/common/clear-lines.type.ts';
import { REAL_ELK_HOOK_TIMEOUT_MS, REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import {
  CLEAR_POSITIONS_STUB,
  COLUMN_GRAPH_STUB,
  COLUMN_IDS_STUB,
  COLUMN_POSITIONS_STUB,
  FOLDERS_GRAPH_STUB,
  FOLDERS_POSITIONS_STUB,
  OFF_ROW_FOLDERS_POSITIONS_STUB,
  ROW_MATE_GRAPH_STUB,
  ROW_MATE_POSITIONS_STUB,
  ROW_POSITIONS_STUB
} from '../test/stubs/clear-lines.stub.ts';
import {
  clearedRealOf,
  clearedRepoOf,
  frameOf,
  swappedRowPairsOf,
  widthCapOf,
  xOf,
  ysOf
} from '../test/utils/clear-lines-check.spec.util.ts';
import { fanOf, pastCapOf, wideColumnOf } from '../test/utils/clear-lines-graph.spec.util.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { leafWidthOf, straightCrossingsOf } from '../test/utils/straight-lines.spec.util.ts';
import { u0InputOf } from '../test/utils/u0-layout.spec.util.ts';
import { clearLinesOf } from './clear-lines.util.ts';

const LEAF_WIDTH = 100;

describe('FEATURE: clear straight lines of package boxes', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  describe('GIVEN three leaves in a column a, b, c and an edge a→c', () => {
    describe('WHEN cleared', () => {
      it('THEN the line crosses no box', () => {
        const result = clearLinesOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB, frozenNow);
        const crossings = straightCrossingsOf(COLUMN_GRAPH_STUB, result, 2);

        expect(crossings).toBe(0);
      });

      it('THEN every y equals the input', () => {
        const result = clearLinesOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB, frozenNow);

        expect(ysOf(result)).toStrictEqual(ysOf(COLUMN_POSITIONS_STUB));
      });

      it('THEN b moved', () => {
        const result = clearLinesOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB, frozenNow);
        const movedB = result['b'];

        assert(movedB, 'b has no position');

        expect(movedB.x).not.toBe(50);
      });
    });

    it('WHEN b already sits clear of the line THEN the input comes back', () => {
      const result = clearLinesOf(COLUMN_GRAPH_STUB, CLEAR_POSITIONS_STUB, frozenNow);

      expect(result).toStrictEqual(CLEAR_POSITIONS_STUB);
    });
  });

  describe('GIVEN the crossed column with d a row gap left of b, the line right of b', () => {
    it('WHEN cleared THEN d stays left of b, the two boxes apart', () => {
      const result = clearLinesOf(ROW_MATE_GRAPH_STUB, ROW_MATE_POSITIONS_STUB, frozenNow);
      const gap = xOf(result, 'b') - xOf(result, 'd');

      expect(gap).toBeGreaterThan(LEAF_WIDTH);
    });
  });

  describe('GIVEN a column of 450 px leaves whose lines only clear past the width cap', () => {
    it('WHEN cleared THEN the width stays within the cap', () => {
      const { graph, input } = wideColumnOf(4);
      const widthCap = widthCapOf(leafWidthOf(graph, input));

      const result = clearLinesOf(graph, input, frozenNow);
      const width = leafWidthOf(graph, result);

      expect(width).toBeLessThanOrEqual(widthCap);
    });
  });

  describe('GIVEN a fan of 4 lines from one top leaf split around the boxes of a middle row, no room between the lines', () => {
    it('WHEN cleared THEN the middle boxes leave the fan and no line crosses a box', () => {
      const { graph, input } = fanOf(4);

      const result = clearLinesOf(graph, input, frozenNow);
      const crossings = straightCrossingsOf(graph, result, 2);

      expect(crossings).toBe(0);
    });

    it('WHEN cleared THEN the width stays within the cap', () => {
      const { graph, input } = fanOf(4);
      const widthCap = widthCapOf(leafWidthOf(graph, input));

      const result = clearLinesOf(graph, input, frozenNow);
      const width = leafWidthOf(graph, result);

      expect(width).toBeLessThanOrEqual(widthCap);
    });
  });

  describe('GIVEN a, b, c side by side in a row and an edge a→c', () => {
    it('WHEN cleared THEN the input comes back', () => {
      const result = clearLinesOf(COLUMN_GRAPH_STUB, ROW_POSITIONS_STUB, frozenNow);

      expect(result).toStrictEqual(ROW_POSITIONS_STUB);
    });
  });

  describe('GIVEN two folders side by side, the right one a single leaf in no row of the left one', () => {
    it('WHEN cleared THEN the two folder frames do not overlap', () => {
      const result = clearLinesOf(FOLDERS_GRAPH_STUB, OFF_ROW_FOLDERS_POSITIONS_STUB, frozenNow);
      const left = frameOf(COLUMN_IDS_STUB, result);
      const right = frameOf(['g'], result);

      expect(right.x1).toBeGreaterThanOrEqual(left.x2);
    });
  });

  describe('GIVEN two folders side by side, the right one a single leaf beside the crossed leaf', () => {
    it('WHEN cleared THEN the two folder frames do not overlap', () => {
      const result = clearLinesOf(FOLDERS_GRAPH_STUB, FOLDERS_POSITIONS_STUB, frozenNow);
      const left = frameOf(COLUMN_IDS_STUB, result);
      const right = frameOf(['g'], result);

      expect(right.x1).toBeGreaterThanOrEqual(left.x2);
    });

    it('WHEN cleared THEN the line crosses no box', () => {
      const result = clearLinesOf(FOLDERS_GRAPH_STUB, FOLDERS_POSITIONS_STUB, frozenNow);
      const crossings = straightCrossingsOf(FOLDERS_GRAPH_STUB, result, 2);

      expect(crossings).toBe(0);
    });

    it('WHEN cleared THEN the width stays within the cap', () => {
      const widthCap = widthCapOf(leafWidthOf(FOLDERS_GRAPH_STUB, FOLDERS_POSITIONS_STUB));

      const result = clearLinesOf(FOLDERS_GRAPH_STUB, FOLDERS_POSITIONS_STUB, frozenNow);
      const width = leafWidthOf(FOLDERS_GRAPH_STUB, result);

      expect(width).toBeLessThanOrEqual(widthCap);
    });
  });

  describe('GIVEN the crossed column among 1500 leaves and 1400 edges, past the leaves × edges cap', () => {
    it('WHEN cleared THEN the input comes back', () => {
      const { graph, input } = pastCapOf(1497, 1399);

      const result = clearLinesOf(graph, input, frozenNow);

      expect(result).toStrictEqual(input);
    });
  });

  describe('GIVEN the U0 grouped package layout by real elkjs', () => {
    describe('WHEN cleared', () => {
      let cleared: Cleared;

      beforeAll(async () => {
        const input = u0InputOf('pkgGrouped');

        cleared = await clearedRealOf(input);
      }, REAL_ELK_HOOK_TIMEOUT_MS);

      it('THEN the result crosses no more boxes than the input, 12 px margin included', () => {
        const before = straightCrossingsOf(cleared.graph, cleared.input, -12);
        const after = straightCrossingsOf(cleared.graph, cleared.result, -12);

        expect(after).toBeLessThanOrEqual(before);
      });

      it('THEN the width stays within the cap', () => {
        const widthCap = widthCapOf(leafWidthOf(cleared.graph, cleared.input));
        const width = leafWidthOf(cleared.graph, cleared.result);

        expect(width).toBeLessThanOrEqual(widthCap);
      });

      it('THEN the leaves of every row keep their left-to-right order', () => {
        const swapped = swappedRowPairsOf(cleared);

        expect(swapped).toStrictEqual([]);
      });

      it('THEN every y equals the input', () => {
        const ys = ysOf(cleared.result);

        expect(ys).toStrictEqual(ysOf(cleared.input));
      });
    });
  });

  describe('GIVEN the repo fixture laid out by real elkjs with the current options', () => {
    it('WHEN the flat view is cleared THEN it crosses no more boxes than before', async () => {
      const { graph, input, result } = await clearedRepoOf('flat');
      const before = straightCrossingsOf(graph, input, 2);
      const after = straightCrossingsOf(graph, result, 2);

      expect(after).toBeLessThanOrEqual(before);
    });

    it('WHEN the grouped view is cleared THEN it crosses no more boxes than before', async () => {
      const { graph, input, result } = await clearedRepoOf('folders');
      const before = straightCrossingsOf(graph, input, 2);
      const after = straightCrossingsOf(graph, result, 2);

      expect(after).toBeLessThanOrEqual(before);
    });
  });
});
