import elkConstructor from 'elkjs/lib/elk.bundled.js';
import { describe, expect, it } from 'vitest';

import type { LayoutGrouping } from '../../../bridge/common/graph-message.type.ts';
import { nestedCentresOf } from '../../utils/elk-centres.util.ts';
import { REAL_ELK_TIMEOUT_MS } from '../common/real-elk.const.ts';
import { REPO_MODES, U0_BASELINE, U0_PACKAGE_VIEWS } from '../common/straight-lines.const.ts';
import type { StraightLines } from '../common/straight-lines.type.ts';
import type { U0PackageView } from '../common/u0-workspace.type.ts';
import { CLEAR_POSITIONS_STUB, COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB } from '../stubs/clear-lines.stub.ts';
import { leafWidthOf, repoInputOf, straightCrossingsOf } from './straight-lines.spec.util.ts';
import { u0InputOf } from './u0-layout.spec.util.ts';

const laidOutRepoOf = async (mode: LayoutGrouping): Promise<number> => {
  const elk = new elkConstructor();
  const input = repoInputOf(mode);
  const laidOut = await elk.layout(input);
  const positions = nestedCentresOf(laidOut);

  return straightCrossingsOf(laidOut, positions, 2);
};

const u0MetricsOf = async (view: U0PackageView): Promise<StraightLines> => {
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
      const crossings = straightCrossingsOf(COLUMN_GRAPH_STUB, COLUMN_POSITIONS_STUB, 2);

      expect(crossings).toBe(1);
    });

    it('WHEN b moves 150 px right and is counted THEN the line crosses nothing', () => {
      const crossings = straightCrossingsOf(COLUMN_GRAPH_STUB, CLEAR_POSITIONS_STUB, 2);

      expect(crossings).toBe(0);
    });

    it('WHEN b moves 150 px right and is measured THEN the leaf width runs from a left edge to b right edge', () => {
      const width = leafWidthOf(COLUMN_GRAPH_STUB, CLEAR_POSITIONS_STUB);

      expect(width).toBe(250);
    });
  });

  describe('GIVEN the repo fixture laid out by real elkjs', () => {
    it.each(REPO_MODES)('WHEN the %s view is counted THEN some line crosses a box', async (mode) => {
      const crossings = await laidOutRepoOf(mode);

      expect(crossings).toBeGreaterThan(0);
    });
  });

  describe('GIVEN the U0 package views laid out by real elkjs', () => {
    it.each(U0_PACKAGE_VIEWS)('WHEN %s is counted and measured THEN it matches the baseline', async (view) => {
      const metrics = await u0MetricsOf(view);

      expect(metrics).toStrictEqual(U0_BASELINE[view]);
    });
  });
});
