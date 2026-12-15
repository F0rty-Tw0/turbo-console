import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import elkConstructor from 'elkjs/lib/elk.bundled.js';
import { beforeAll, describe, expect, it } from 'vitest';

import { clearLinesOf } from './clear-lines.util.ts';
import { nestedCentresOf } from './elk-centres.util.ts';
import { leafLayoutOf } from './line-crossings.util.ts';
import type { LayoutGrouping } from '../../bridge/common/graph-message.type.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';
import type { Rect } from '../test/common/layout-quality.type.ts';
import { REAL_ELK_HOOK_TIMEOUT_MS, REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { leafWidthOf, repoInputOf, straightCrossingsOf } from '../test/utils/straight-lines.spec.util.ts';
import { u0InputOf } from '../test/utils/u0-layout.spec.util.ts';

type Cleared = {
  readonly graph: ElkNode;
  readonly input: Positions;
  readonly result: Positions;
};

const LEAF_WIDTH = 100;

const LEAF_HEIGHT = 40;

const FOLDER_PADDING = 32;

const idsOf = (prefix: string, count: number): string[] => Array.from({ length: count }, (_, index): string => `${prefix}${index}`);

const leafOf = (id: string): ElkNode => {
  const leaf: ElkNode = { id, width: LEAF_WIDTH, height: LEAF_HEIGHT };

  return leaf;
};

const EDGE_A_C: ElkEdge = { id: 'a->c', sources: ['a'], targets: ['c'] };

const COLUMN_IDS = ['a', 'b', 'c'];

const COLUMN_LEAVES = COLUMN_IDS.map(leafOf);

const COLUMN_GRAPH: ElkNode = { id: 'root', children: COLUMN_LEAVES, edges: [EDGE_A_C] };

const TOP: Position = { x: 50, y: 20 };

const BOTTOM: Position = { x: 50, y: 180 };

const MIDDLE: Position = { x: 50, y: 100 };

const MIDDLE_CLEAR: Position = { x: 200, y: 100 };

const MIDDLE_RIGHT_OF_LINE: Position = { x: 60, y: 100 };

const BESIDE_MIDDLE: Position = { x: 60 + 100 + 84, y: 100 };

const BESIDE_BELOW_MIDDLE: Position = { x: 60 + 100 + 84, y: 140 };

const ROW_LEFT: Position = { x: 50, y: 20 };

const ROW_MIDDLE: Position = { x: 200, y: 20 };

const ROW_RIGHT: Position = { x: 350, y: 20 };

const COLUMN_POSITIONS: Positions = { a: TOP, b: MIDDLE, c: BOTTOM };

const CLEAR_POSITIONS: Positions = { a: TOP, b: MIDDLE_CLEAR, c: BOTTOM };

const ROW_POSITIONS: Positions = { a: ROW_LEFT, b: ROW_MIDDLE, c: ROW_RIGHT };

const MIDDLE_LEFT_OF_LINE: Position = { x: 40, y: 100 };

const ROW_GAP_LEFT: Position = { x: 40 - 100 - 20, y: 100 };

const ROW_MATE_IDS = ['a', 'b', 'c', 'd'];

const ROW_MATE_LEAVES = ROW_MATE_IDS.map(leafOf);

const ROW_MATE_GRAPH: ElkNode = { id: 'root', children: ROW_MATE_LEAVES, edges: [EDGE_A_C] };

const ROW_MATE_POSITIONS: Positions = { a: TOP, b: MIDDLE_LEFT_OF_LINE, c: BOTTOM, d: ROW_GAP_LEFT };

const LEFT_FOLDER: ElkNode = { id: 'left', children: COLUMN_LEAVES };

const RIGHT_LEAVES = [leafOf('g')];

const RIGHT_FOLDER: ElkNode = { id: 'right', children: RIGHT_LEAVES };

const FOLDERS_GRAPH: ElkNode = { id: 'root', children: [LEFT_FOLDER, RIGHT_FOLDER], edges: [EDGE_A_C] };

const FOLDERS_POSITIONS: Positions = { a: TOP, b: MIDDLE_RIGHT_OF_LINE, c: BOTTOM, g: BESIDE_MIDDLE };

const OFF_ROW_FOLDERS_POSITIONS: Positions = { ...FOLDERS_POSITIONS, g: BESIDE_BELOW_MIDDLE };

const widthCapOf = (width: number): number => Math.max(2 * width, width + 400);

const ysOf = (positions: Positions): number[] => Object.values(positions).map((position) => position.y);

const xOf = (positions: Positions, id: string): number => positions[id]?.x ?? 0;

const yOf = (positions: Positions, id: string): number => positions[id]?.y ?? 0;

const idAt = (layout: LeafLayout, index: number): string => layout.ids[index] ?? '';

const valueAt = (values: Float64Array, index: number): number => values[index] ?? 0;

/** The box of a folder of fixture leaves: its members' boxes grown by the folder padding. */
const frameOf = (ids: string[], positions: Positions): Rect => {
  const xs = ids.map((id) => xOf(positions, id));
  const ys = ids.map((id) => yOf(positions, id));
  const x1 = Math.min(...xs) - LEAF_WIDTH / 2 - FOLDER_PADDING;
  const x2 = Math.max(...xs) + LEAF_WIDTH / 2 + FOLDER_PADDING;
  const y1 = Math.min(...ys) - LEAF_HEIGHT / 2 - FOLDER_PADDING;
  const y2 = Math.max(...ys) + LEAF_HEIGHT / 2 + FOLDER_PADDING;
  const frame: Rect = { x1, y1, x2, y2 };

  return frame;
};

/** Whether leaves `i` and `j` overlap in y, `i` sat left of `j` in the input and not in the result. */
const isSwappedPair = (cleared: Cleared, layout: LeafLayout, i: number, j: number): boolean => {
  const left = idAt(layout, i);
  const right = idAt(layout, j);
  const reach = (valueAt(layout.height, i) + valueAt(layout.height, j)) / 2;
  const rise = Math.abs(valueAt(layout.y, i) - valueAt(layout.y, j));
  const isLeftOf = xOf(cleared.input, left) < xOf(cleared.input, right);
  const isStillLeftOf = xOf(cleared.result, left) < xOf(cleared.result, right);

  return rise < reach && isLeftOf && !isStillLeftOf;
};

/** Every pair of leaves of one row whose left-to-right order the result swapped. */
const swappedRowPairsOf = (cleared: Cleared): string[] => {
  const layout = leafLayoutOf(cleared.graph, cleared.input);
  const pairs = layout.ids.flatMap((left, i) => layout.ids.map((right, j): [string, number, number] => [`${left}|${right}`, i, j]));
  const isSwapped = ([, i, j]: [string, number, number]): boolean => isSwappedPair(cleared, layout, i, j);

  return pairs.filter(isSwapped).map(([name]) => name);
};

/** The crossed column a, b, c plus a far column of `leafCount` leaves joined by `edgeCount` short edges that cross nothing. */
const pastCapOf = (leafCount: number, edgeCount: number): Cleared => {
  const ids = Array.from({ length: leafCount }, (_, index): string => `n${index}`);
  const edgeOf = (index: number): ElkEdge => {
    const edge: ElkEdge = { id: `e${index}`, sources: [`n${index}`], targets: [`n${index + 1}`] };

    return edge;
  };
  const placeOf = (id: string, index: number): [string, Position] => {
    const centre: Position = { x: 1000, y: 1000 + index * 100 };

    return [id, centre];
  };
  const chainEdges = Array.from({ length: edgeCount }, (_, index): ElkEdge => edgeOf(index));
  const chainLeaves = ids.map(leafOf);
  const graph: ElkNode = { id: 'root', children: [...COLUMN_LEAVES, ...chainLeaves], edges: [EDGE_A_C, ...chainEdges] };
  const chain: Positions = Object.fromEntries(ids.map(placeOf));
  const input: Positions = { ...COLUMN_POSITIONS, ...chain };
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};

/** A top leaf linked to each of `count` bottom leaves, a middle row in the way, each line through a middle box. */
const fanOf = (count: number): Cleared => {
  const indices = Array.from({ length: count }, (_, index): number => index);
  const edgeOf = (index: number): ElkEdge => {
    const edge: ElkEdge = { id: `e${index}`, sources: ['t'], targets: [`b${index}`] };

    return edge;
  };
  const rowOf = (index: number): [string, Position][] => {
    const middle: Position = { x: 60 + 120 * index, y: 150 };
    const bottom: Position = { x: 60 + 120 * index, y: 300 };

    return [
      [`m${index}`, middle],
      [`b${index}`, bottom]
    ];
  };
  const top: Position = { x: 60 + 60 * (count - 1), y: 0 };
  const entries = indices.flatMap(rowOf);
  const ids = entries.map(([id]) => id);
  const allIds = ['t', ...ids];
  const children = allIds.map(leafOf);
  const edges = indices.map(edgeOf);
  const graph: ElkNode = { id: 'root', children, edges };
  const rest: Positions = Object.fromEntries(entries);
  const input: Positions = { t: top, ...rest };
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};

/** A top leaf linked to each of `count` leaves stacked below it, all 450 px wide in one column: clearing every line needs more than twice the width. */
const wideColumnOf = (count: number): Cleared => {
  const belowIds = idsOf('b', count);
  const ids = ['t', ...belowIds];
  const wideOf = (id: string): ElkNode => {
    const leaf: ElkNode = { id, width: 450, height: LEAF_HEIGHT };

    return leaf;
  };
  const placeOf = (id: string, index: number): [string, Position] => {
    const centre: Position = { x: 50, y: 20 + 80 * index };

    return [id, centre];
  };
  const edgeOf = (id: string): ElkEdge => {
    const edge: ElkEdge = { id: `t->${id}`, sources: ['t'], targets: [id] };

    return edge;
  };
  const children = ids.map(wideOf);
  const edges = belowIds.map(edgeOf);
  const graph: ElkNode = { id: 'root', children, edges };
  const input: Positions = Object.fromEntries(ids.map(placeOf));
  const cleared: Cleared = { graph, input, result: input };

  return cleared;
};

const clearedRealOf = async (input: ElkNode): Promise<Cleared> => {
  const elk = new elkConstructor();
  const graph = await elk.layout(input);
  const positions = nestedCentresOf(graph);
  const result = clearLinesOf(graph, positions, frozenNow);
  const cleared: Cleared = { graph, input: positions, result };

  return cleared;
};

const clearedRepoOf = async (mode: LayoutGrouping): Promise<Cleared> => {
  const input = repoInputOf(mode);

  return clearedRealOf(input);
};

describe('FEATURE: clear straight lines of package boxes', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  describe('GIVEN three leaves in a column a, b, c and an edge a→c', () => {
    describe('WHEN cleared', () => {
      it('THEN the line crosses no box', () => {
        const result = clearLinesOf(COLUMN_GRAPH, COLUMN_POSITIONS, frozenNow);

        expect(straightCrossingsOf(COLUMN_GRAPH, result, 2)).toBe(0);
      });

      it('THEN every y equals the input', () => {
        const result = clearLinesOf(COLUMN_GRAPH, COLUMN_POSITIONS, frozenNow);

        expect(ysOf(result)).toStrictEqual(ysOf(COLUMN_POSITIONS));
      });

      it('THEN b moved', () => {
        const result = clearLinesOf(COLUMN_GRAPH, COLUMN_POSITIONS, frozenNow);

        expect(result['b']?.x).not.toBe(50);
      });
    });

    it('WHEN b already sits clear of the line THEN the input comes back', () => {
      const result = clearLinesOf(COLUMN_GRAPH, CLEAR_POSITIONS, frozenNow);

      expect(result).toStrictEqual(CLEAR_POSITIONS);
    });
  });

  describe('GIVEN the crossed column with d a row gap left of b, the line right of b', () => {
    it('WHEN cleared THEN d stays left of b, the two boxes apart', () => {
      const result = clearLinesOf(ROW_MATE_GRAPH, ROW_MATE_POSITIONS, frozenNow);

      expect(xOf(result, 'b') - xOf(result, 'd')).toBeGreaterThan(LEAF_WIDTH);
    });
  });

  describe('GIVEN a column of 450 px leaves whose lines only clear past the width cap', () => {
    it('WHEN cleared THEN the width stays within the cap', () => {
      const { graph, input } = wideColumnOf(4);
      const width = leafWidthOf(graph, input);

      const result = clearLinesOf(graph, input, frozenNow);

      expect(leafWidthOf(graph, result)).toBeLessThanOrEqual(widthCapOf(width));
    });
  });

  describe('GIVEN a fan of 4 lines from one top leaf split around the boxes of a middle row, no room between the lines', () => {
    it('WHEN cleared THEN the middle boxes leave the fan and no line crosses a box', () => {
      const { graph, input } = fanOf(4);

      const result = clearLinesOf(graph, input, frozenNow);

      expect(straightCrossingsOf(graph, result, 2)).toBe(0);
    });

    it('WHEN cleared THEN the width stays within the cap', () => {
      const { graph, input } = fanOf(4);
      const width = leafWidthOf(graph, input);

      const result = clearLinesOf(graph, input, frozenNow);

      expect(leafWidthOf(graph, result)).toBeLessThanOrEqual(widthCapOf(width));
    });
  });

  describe('GIVEN a, b, c side by side in a row and an edge a→c', () => {
    it('WHEN cleared THEN the input comes back', () => {
      const result = clearLinesOf(COLUMN_GRAPH, ROW_POSITIONS, frozenNow);

      expect(result).toStrictEqual(ROW_POSITIONS);
    });
  });

  describe('GIVEN two folders side by side, the right one a single leaf in no row of the left one', () => {
    it('WHEN cleared THEN the two folder frames do not overlap', () => {
      const result = clearLinesOf(FOLDERS_GRAPH, OFF_ROW_FOLDERS_POSITIONS, frozenNow);
      const left = frameOf(COLUMN_IDS, result);
      const right = frameOf(['g'], result);

      expect(right.x1).toBeGreaterThanOrEqual(left.x2);
    });
  });

  describe('GIVEN two folders side by side, the right one a single leaf beside the crossed leaf', () => {
    it('WHEN cleared THEN the two folder frames do not overlap', () => {
      const result = clearLinesOf(FOLDERS_GRAPH, FOLDERS_POSITIONS, frozenNow);
      const left = frameOf(COLUMN_IDS, result);
      const right = frameOf(['g'], result);

      expect(right.x1).toBeGreaterThanOrEqual(left.x2);
    });

    it('WHEN cleared THEN the line crosses no box', () => {
      const result = clearLinesOf(FOLDERS_GRAPH, FOLDERS_POSITIONS, frozenNow);

      expect(straightCrossingsOf(FOLDERS_GRAPH, result, 2)).toBe(0);
    });

    it('WHEN cleared THEN the width stays within the cap', () => {
      const width = leafWidthOf(FOLDERS_GRAPH, FOLDERS_POSITIONS);

      const result = clearLinesOf(FOLDERS_GRAPH, FOLDERS_POSITIONS, frozenNow);

      expect(leafWidthOf(FOLDERS_GRAPH, result)).toBeLessThanOrEqual(widthCapOf(width));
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
    let cleared: Cleared;

    beforeAll(async () => {
      const input = u0InputOf('pkgGrouped');

      cleared = await clearedRealOf(input);
    }, REAL_ELK_HOOK_TIMEOUT_MS);

    it('THEN the result crosses no more boxes than the input, 12 px margin included', () => {
      const before = straightCrossingsOf(cleared.graph, cleared.input, -12);

      expect(straightCrossingsOf(cleared.graph, cleared.result, -12)).toBeLessThanOrEqual(before);
    });

    it('THEN the width stays within the cap', () => {
      const width = leafWidthOf(cleared.graph, cleared.input);

      expect(leafWidthOf(cleared.graph, cleared.result)).toBeLessThanOrEqual(widthCapOf(width));
    });

    it('THEN the leaves of every row keep their left-to-right order', () => {
      expect(swappedRowPairsOf(cleared)).toStrictEqual([]);
    });

    it('THEN every y equals the input', () => {
      expect(ysOf(cleared.result)).toStrictEqual(ysOf(cleared.input));
    });
  });

  describe('GIVEN the repo fixture laid out by real elkjs with the current options', () => {
    it('WHEN the flat view is cleared THEN it crosses no more boxes than before', async () => {
      const { graph, input, result } = await clearedRepoOf('flat');

      expect(straightCrossingsOf(graph, result, 2)).toBeLessThanOrEqual(straightCrossingsOf(graph, input, 2));
    });

    it('WHEN the grouped view is cleared THEN it crosses no more boxes than before', async () => {
      const { graph, input, result } = await clearedRepoOf('folders');

      expect(straightCrossingsOf(graph, result, 2)).toBeLessThanOrEqual(straightCrossingsOf(graph, input, 2));
    });
  });
});
