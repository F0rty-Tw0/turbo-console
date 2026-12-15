import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import elkConstructor from 'elkjs/lib/elk.bundled.js';
import { describe, expect, it } from 'vitest';

import { nestedCentresOf } from './elk-centres.util.ts';
import type { LayoutGrouping } from '../../bridge/common/graph-message.type.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import { U0_BASELINE } from '../test/common/straight-lines.const.ts';
import type { StraightLines } from '../test/common/straight-lines.type.ts';
import { leafWidthOf, repoInputOf, straightCrossingsOf } from '../test/utils/straight-lines.spec.util.ts';
import { u0InputOf } from '../test/utils/u0-layout.spec.util.ts';

const LEAF_A: ElkNode = { id: 'a', width: 100, height: 40 };

const LEAF_B: ElkNode = { id: 'b', width: 100, height: 40 };

const LEAF_C: ElkNode = { id: 'c', width: 100, height: 40 };

const EDGE_A_C: ElkEdge = { id: 'a->c', sources: ['a'], targets: ['c'] };

const COLUMN_GRAPH: ElkNode = { id: 'root', children: [LEAF_A, LEAF_B, LEAF_C], edges: [EDGE_A_C] };

const TOP: Position = { x: 50, y: 20 };

const MIDDLE: Position = { x: 50, y: 100 };

const MOVED_MIDDLE: Position = { x: 250, y: 100 };

const BOTTOM: Position = { x: 50, y: 180 };

const COLUMN_POSITIONS: Positions = { a: TOP, b: MIDDLE, c: BOTTOM };

const MOVED_POSITIONS: Positions = { a: TOP, b: MOVED_MIDDLE, c: BOTTOM };

const laidOutRepoOf = async (mode: LayoutGrouping): Promise<number> => {
  const elk = new elkConstructor();
  const input = repoInputOf(mode);
  const laidOut = await elk.layout(input);
  const positions = nestedCentresOf(laidOut);

  return straightCrossingsOf(laidOut, positions, 2);
};

const u0MetricsOf = async (view: 'pkgFlat' | 'pkgGrouped'): Promise<StraightLines> => {
  const elk = new elkConstructor();
  const input = u0InputOf(view);
  const laidOut = await elk.layout(input);
  const positions = nestedCentresOf(laidOut);
  const crossings = straightCrossingsOf(laidOut, positions, 2);
  const width = leafWidthOf(laidOut, positions);
  const metrics: StraightLines = { crossings, width };

  return metrics;
};

describe('FEATURE: straight centre-to-centre lines through package boxes', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  describe('GIVEN three leaves in a column a, b, c and an edge a→c', () => {
    it('WHEN counted with inset 2 THEN the line crosses b once', () => {
      expect(straightCrossingsOf(COLUMN_GRAPH, COLUMN_POSITIONS, 2)).toBe(1);
    });

    it('WHEN b moves 200 px right and is counted THEN the line crosses nothing', () => {
      expect(straightCrossingsOf(COLUMN_GRAPH, MOVED_POSITIONS, 2)).toBe(0);
    });

    it('WHEN measured THEN the leaf width is the column width', () => {
      expect(leafWidthOf(COLUMN_GRAPH, MOVED_POSITIONS)).toBe(300);
    });
  });

  describe('GIVEN the repo fixture laid out by real elkjs', () => {
    it('WHEN the flat view is counted THEN some line crosses a box', async () => {
      expect(await laidOutRepoOf('flat')).toBeGreaterThan(0);
    });

    it('WHEN the grouped view is counted THEN some line crosses a box', async () => {
      expect(await laidOutRepoOf('folders')).toBeGreaterThan(0);
    });
  });

  describe('GIVEN the U0 package views laid out by real elkjs', () => {
    it('WHEN pkgFlat is counted and measured THEN it matches the baseline', async () => {
      expect(await u0MetricsOf('pkgFlat')).toStrictEqual(U0_BASELINE.pkgFlat);
    });

    it('WHEN pkgGrouped is counted and measured THEN it matches the baseline', async () => {
      expect(await u0MetricsOf('pkgGrouped')).toStrictEqual(U0_BASELINE.pkgGrouped);
    });
  });
});
