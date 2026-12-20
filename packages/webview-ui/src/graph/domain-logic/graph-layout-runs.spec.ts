import { beforeEach, describe, expect, it } from 'vitest';

import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import type { LayoutsRig } from '../test/common/graph-layouts.type.ts';
import {
  CLEAR_ROUTES_STUB,
  CROSSED_POSITIONS_STUB,
  CROSSED_ROUTES_STUB,
  CROSSED_STATE_STUB,
  GROUPED_POSITIONS_STUB,
  STATE_STUB
} from '../test/stubs/graph-layouts.stub.ts';
import { isGroupedGraph, layoutsRigOf, resultOf } from '../test/utils/graph-layouts.spec.util.ts';
import { GraphLayoutRuns } from './graph-layout-runs.ts';

const GROUPED_RESULT: LayoutResult = resultOf('h1', GROUPED_POSITIONS_STUB);

const CROSSED_ELK: LayoutResult = resultOf('h1', CROSSED_POSITIONS_STUB);

const CROSSED_RESULT: LayoutResult = { ...CROSSED_ELK, routes: CROSSED_ROUTES_STUB };

const CROSSED_FALLBACK_BARE: LayoutResult = resultOf('h1', CROSSED_POSITIONS_STUB, 'fallback');

const CROSSED_FALLBACK: LayoutResult = { ...CROSSED_FALLBACK_BARE, routes: CROSSED_ROUTES_STUB };

const positionsIn = (result: LayoutResult | null): Positions => result?.positions ?? {};

const ysOf = (positions: Positions): number[] => {
  const centres = Object.values(positions);

  return centres.map((position): number => position.y);
};

const CROSSED_YS: number[] = ysOf(CROSSED_POSITIONS_STUB);

const CROSSED_B_X = CROSSED_POSITIONS_STUB['b']?.x;

describe('FEATURE: GraphLayoutRuns', () => {
  let rig: LayoutsRig;
  let runs: GraphLayoutRuns;

  beforeEach(() => {
    rig = layoutsRigOf();
    runs = new GraphLayoutRuns(rig.deps);
  });

  describe('GIVEN no graph drawn', () => {
    it('WHEN a run is asked THEN it answers null and the runner never runs', async () => {
      const result = await runs.run('flat');

      expect(result).toBeNull();
      expect(rig.runs.count()).toBe(0);
    });
  });

  describe('GIVEN a grouped run in flight', () => {
    let landed: Promise<LayoutResult | null>;

    beforeEach(() => {
      rig.setDrawn(STATE_STUB);
      landed = runs.run('folders');
    });

    it('THEN folders is running, flat is not, and the runner got the grouped graph', () => {
      expect(runs.isRunning('folders')).toBe(true);
      expect(runs.isRunning('flat')).toBe(false);
      expect(isGroupedGraph(rig.runs.graphOf(0))).toBe(true);
    });

    it('WHEN it lands THEN it answers the result and nothing is running', async () => {
      await rig.runs.settle(0, GROUPED_RESULT);

      expect(await landed).toStrictEqual(GROUPED_RESULT);
      expect(runs.isRunning('folders')).toBe(false);
    });

    it('WHEN a flat run replaces it and the dropped run settles THEN flat is still running', async () => {
      void runs.run('flat');
      await rig.runs.settle(0, null);

      expect(runs.isRunning('flat')).toBe(true);
    });

    it('WHEN the runs are forgotten THEN nothing is running', () => {
      runs.forget();

      expect(runs.isRunning('folders')).toBe(false);
    });
  });

  describe('GIVEN the crossed graph drawn', () => {
    const landedOf = async (settled: LayoutResult | null): Promise<LayoutResult | null> => {
      const landed = runs.run('flat');

      await rig.runs.settle(0, settled);

      return landed;
    };

    beforeEach(() => {
      rig.setDrawn(CROSSED_STATE_STUB);
    });

    it('WHEN an ELK run lands THEN b slides along x off the a to c line and no box moves along y', async () => {
      const result = await landedOf(CROSSED_RESULT);

      const positions = positionsIn(result);
      const ys = ysOf(positions);

      expect(positions).not.toHaveProperty('b.x', CROSSED_B_X);
      expect(ys).toStrictEqual(CROSSED_YS);
    });

    it('WHEN an ELK run lands THEN the route of the moved a to c edge is dropped and the unmoved edge keeps its', async () => {
      const result = await landedOf(CROSSED_RESULT);

      expect(result).toHaveProperty('routes', CLEAR_ROUTES_STUB);
    });

    it('WHEN a fallback run lands THEN the runner result comes back as it was', async () => {
      const result = await landedOf(CROSSED_FALLBACK);

      expect(result).toStrictEqual(CROSSED_FALLBACK);
    });

    it('WHEN the runner answers null THEN the run answers null', async () => {
      const result = await landedOf(null);

      expect(result).toBeNull();
    });
  });
});
