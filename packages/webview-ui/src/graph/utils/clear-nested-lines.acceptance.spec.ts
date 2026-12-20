import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { NestedPlacement, NestedSceneName } from '../test/common/nested-scenes.type.ts';
import { REAL_ELK_HOOK_TIMEOUT_MS, REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import { widthCapOf, ysOf } from '../test/utils/clear-lines-check.spec.util.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { droppedOf, laidSceneOf, linesNearCardsOf, newClashesOf } from '../test/utils/nested-scenes.spec.util.ts';
import { seededRandomOf } from '../test/utils/seeded-random.spec.util.ts';
import { leafWidthOf } from '../test/utils/straight-lines.spec.util.ts';
import { clearLinesOf } from './clear-lines.util.ts';
import { clearNestedLinesOf } from './clear-nested-lines.util.ts';

type ClearedDrop = {
  readonly dropped: NestedPlacement;
  readonly cleared: Positions;
};

const SCENES: NestedSceneName[] = ['coreFolders', 'vscodeFeature'];

const DROPS = 100;

const DROP_SEED = 1;

/** Past the pass's 200 ms budget, short of its 400 ms repair limit. */
const PAST_BUDGET_MS = 201;

const PAST_REPAIR_MS = 401;

/** One check repairs in at most 400 sweeps, a clock read each. */
const CLOCK_CALLS_MAX = 1000;

const clearedOf = (placement: NestedPlacement, now: () => number): Positions => {
  const { graph, titleWidths, positions } = placement;

  return clearNestedLinesOf(graph, titleWidths, positions, now);
};

/** `placement` with one card dropped onto another and cleared, `DROPS` seeded times, each drop from the undropped positions. */
const clearedDropsOf = (placement: NestedPlacement): ClearedDrop[] => {
  const random = seededRandomOf(DROP_SEED);
  const dropOf = (): ClearedDrop => {
    const positions = droppedOf(placement.positions, random);
    const dropped: NestedPlacement = { ...placement, positions };
    const cleared = clearedOf(dropped, frozenNow);
    const drop: ClearedDrop = { dropped, cleared };

    return drop;
  };

  return Array.from({ length: DROPS }, dropOf);
};

const sumOf = (counts: number[]): number => counts.reduce((sum, count) => sum + count, 0);

describe('FEATURE: folder-safe clear-lines pass over real elkjs module layouts', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  let placements: Record<NestedSceneName, NestedPlacement>;

  beforeAll(async () => {
    placements = { coreFolders: await laidSceneOf('coreFolders'), vscodeFeature: await laidSceneOf('vscodeFeature') };
  }, REAL_ELK_HOOK_TIMEOUT_MS);

  describe.each(SCENES)('GIVEN the captured %s scene', (name) => {
    it('WHEN cleared THEN at most half as many lines run through cards', () => {
      const placement = placements[name];
      const before = linesNearCardsOf(placement, placement.positions, 0);

      const cleared = clearedOf(placement, frozenNow);

      expect(linesNearCardsOf(placement, cleared, 0)).toBeLessThanOrEqual(before / 2);
    });

    it('WHEN cleared THEN no card or frame gains a clash', () => {
      const placement = placements[name];

      const cleared = clearedOf(placement, frozenNow);

      expect(newClashesOf(placement, cleared)).toStrictEqual([]);
    });

    it('WHEN cleared THEN every y equals the input', () => {
      const placement = placements[name];

      const cleared = clearedOf(placement, frozenNow);

      expect(ysOf(cleared)).toStrictEqual(ysOf(placement.positions));
    });

    it('WHEN cleared THEN the width stays within the cap', () => {
      const placement = placements[name];
      const widthCap = widthCapOf(leafWidthOf(placement.graph, placement.positions));

      const cleared = clearedOf(placement, frozenNow);

      expect(leafWidthOf(placement.graph, cleared)).toBeLessThanOrEqual(widthCap);
    });

    describe('WHEN one card is dropped onto another, 100 seeded times, and each drop cleared', () => {
      let drops: ClearedDrop[];

      beforeAll(() => {
        drops = clearedDropsOf(placements[name]);
      }, REAL_ELK_HOOK_TIMEOUT_MS);

      it('THEN no drop gains a clash', () => {
        const gained = drops.flatMap(({ dropped, cleared }) => newClashesOf(dropped, cleared));

        expect(gained).toStrictEqual([]);
      });

      it('THEN at most half as many lines run through cards, over all drops', () => {
        const before = sumOf(drops.map(({ dropped }) => linesNearCardsOf(dropped, dropped.positions, 0)));
        const after = sumOf(drops.map(({ dropped, cleared }) => linesNearCardsOf(dropped, cleared, 0)));

        expect(after).toBeLessThanOrEqual(before / 2);
      });
    });
  });

  describe('GIVEN the three-level coreFolders scene, where the package pass adds clashes', () => {
    it('WHEN the package pass clears it THEN cards or frames clash that did not', () => {
      const { graph, positions } = placements.coreFolders;

      const cleared = clearLinesOf(graph, positions, frozenNow);

      expect(newClashesOf(placements.coreFolders, cleared)).not.toStrictEqual([]);
    });

    describe('WHEN the folder-safe pass clears it', () => {
      it('THEN cards move', () => {
        const cleared = clearedOf(placements.coreFolders, frozenNow);

        expect(cleared).not.toBe(placements.coreFolders.positions);
      });

      it('THEN no cards or frames clash that did not', () => {
        const cleared = clearedOf(placements.coreFolders, frozenNow);

        expect(newClashesOf(placements.coreFolders, cleared)).toStrictEqual([]);
      });
    });
  });

  describe('GIVEN a clock past the 200 ms budget from its second reading on', () => {
    it('WHEN coreFolders is cleared THEN the one check that runs still moves cards', () => {
      const now = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValue(PAST_BUDGET_MS);

      const cleared = clearedOf(placements.coreFolders, now);

      expect(cleared).not.toBe(placements.coreFolders.positions);
    });

    it('WHEN coreFolders is cleared THEN the clock is read under 1,000 times', () => {
      const now = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValue(PAST_BUDGET_MS);

      clearedOf(placements.coreFolders, now);

      expect(now.mock.calls.length).toBeLessThan(CLOCK_CALLS_MAX);
    });

    it('WHEN coreFolders is cleared THEN it stops sooner than on a clock that never moves', () => {
      const late = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValue(PAST_BUDGET_MS);
      const frozen = vi.fn<() => number>(frozenNow);

      clearedOf(placements.coreFolders, late);
      clearedOf(placements.coreFolders, frozen);

      expect(late.mock.calls.length).toBeLessThan(frozen.mock.calls.length);
    });
  });

  describe('GIVEN a clock past the 400 ms repair limit from its second reading on', () => {
    it('WHEN coreFolders is cleared THEN the same positions come back', () => {
      const now = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValue(PAST_REPAIR_MS);

      const cleared = clearedOf(placements.coreFolders, now);

      expect(cleared).toBe(placements.coreFolders.positions);
    });
  });
});
