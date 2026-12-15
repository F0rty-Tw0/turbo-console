import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import { clearNestedLinesOf } from './clear-nested-lines.util.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { NestedPlacement } from '../test/common/nested-scenes.type.ts';
import { REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import { widthCapOf, xOf, ysOf } from '../test/utils/clear-lines-check.spec.util.ts';
import { idsOf, pastCapOf, wideColumnOf } from '../test/utils/clear-lines-graph.spec.util.ts';
import { compoundNodeOf } from '../test/utils/elk-pack.spec.util.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { cardOf, placeOf } from '../test/utils/nested-graph.spec.util.ts';
import { linesNearCardsOf, newClashesOf } from '../test/utils/nested-scenes.spec.util.ts';
import { leafWidthOf } from '../test/utils/straight-lines.spec.util.ts';

type TitledCase = [string, ReadonlyMap<string, number>];

const NO_TITLES: ReadonlyMap<string, number> = new Map();

const LINK_A_C: ElkEdge = { id: 'a->c', sources: ['a'], targets: ['c'] };

/** The step between the centres of 60 px cards a row gap apart. */
const APART_PX = 80;

/** The step between the centres of 60 px cards each 20 px over the next. */
const OVERLAPPING_PX = 40;

const COLUMN_IDS = ['a', 'b', 'c'];

const COLUMN = COLUMN_IDS.map(cardOf);

/** Cards a, b, c in one folder, a above c and the link a→c between them; b's centre at `bx`, the line at x 0. */
const columnOf = (bx: number): NestedPlacement => {
  const children = [compoundNodeOf('dir:src', COLUMN)];
  const graph: ElkNode = { id: 'root', children, edges: [LINK_A_C] };
  const positions: Positions = { a: placeOf(0, 0), b: placeOf(bx, 100), c: placeOf(0, 200) };
  const placement: NestedPlacement = { graph, titleWidths: NO_TITLES, positions };

  return placement;
};

/** `count` cards in one row, their centres `step` px apart, a card above and one below it, linked through the row's first card. */
const rowOf = (count: number, step: number): NestedPlacement => {
  const ids = idsOf('r', count);
  const entryOf = (id: string, index: number): [string, Position] => [id, placeOf(step * index, 100)];
  const row: Positions = Object.fromEntries(ids.map(entryOf));
  const cardIds = ['a', 'c', ...ids];
  const children = cardIds.map(cardOf);
  const graph: ElkNode = { id: 'root', children, edges: [LINK_A_C] };
  const positions: Positions = { a: placeOf(0, 0), c: placeOf(0, 200), ...row };
  const placement: NestedPlacement = { graph, titleWidths: NO_TITLES, positions };

  return placement;
};

const LEFT_TITLES: TitledCase[] = [
  ['the left folder', new Map([['dir:left', 264]])],
  ['a folder nested inside the left folder', new Map([['dir:left/in', 200]])]
];

/**
 * A left folder around a nested one around card l, its frame 234 px right of x 0 by the title alone, and 2 px right of it
 * a folder of the column a, b, c, whose link a→c runs right of b's centre and so pushes b left, toward the title.
 */
const titledOf = (titleWidths: ReadonlyMap<string, number>): NestedPlacement => {
  const nested = compoundNodeOf('dir:left/in', [cardOf('l')]);
  const children = [compoundNodeOf('dir:left', [nested]), compoundNodeOf('dir:right', COLUMN)];
  const graph: ElkNode = { id: 'root', children, edges: [LINK_A_C] };
  const positions: Positions = { l: placeOf(0, 100), a: placeOf(308, 0), b: placeOf(298, 100), c: placeOf(308, 200) };
  const placement: NestedPlacement = { graph, titleWidths, positions };

  return placement;
};

const clearedOf = (placement: NestedPlacement): Positions => {
  const { graph, titleWidths, positions } = placement;

  return clearNestedLinesOf(graph, titleWidths, positions, frozenNow);
};

describe('FEATURE: clear straight lines of nested cards', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  describe('GIVEN cards a, b, c in one folder and a link a→c', () => {
    describe('WHEN the line runs through b', () => {
      it('THEN b moves off the line', () => {
        const placement = columnOf(0);

        const cleared = clearedOf(placement);

        expect(linesNearCardsOf(placement, cleared, 0)).toBe(0);
      });

      it('THEN every y equals the input', () => {
        const placement = columnOf(0);

        const cleared = clearedOf(placement);

        expect(ysOf(cleared)).toStrictEqual(ysOf(placement.positions));
      });
    });

    it('WHEN the line runs 5 px beside b THEN b moves 12 px clear of it', () => {
      const placement = columnOf(35);

      const cleared = clearedOf(placement);

      expect(linesNearCardsOf(placement, cleared, 11)).toBe(0);
    });

    it('WHEN the line runs 13 px beside b THEN the same positions come back', () => {
      const placement = columnOf(43);

      const cleared = clearedOf(placement);

      expect(cleared).toBe(placement.positions);
    });
  });

  describe('GIVEN a column of 450 px cards whose lines only clear past the width cap', () => {
    it('WHEN cleared THEN the width stays within the cap', () => {
      const { graph, input } = wideColumnOf(4);
      const widthCap = widthCapOf(leafWidthOf(graph, input));

      const cleared = clearNestedLinesOf(graph, NO_TITLES, input, frozenNow);

      expect(leafWidthOf(graph, cleared)).toBeLessThanOrEqual(widthCap);
    });
  });

  describe('GIVEN a crossed column among chained cards', () => {
    it('WHEN cards × links stay under the cap THEN cards move', () => {
      const { graph, input } = pastCapOf(20, 19);

      const cleared = clearNestedLinesOf(graph, NO_TITLES, input, frozenNow);

      expect(cleared).not.toBe(input);
    });

    it('WHEN cards × links pass 200,000 THEN the same positions come back', () => {
      const { graph, input } = pastCapOf(1497, 1399);

      const cleared = clearNestedLinesOf(graph, NO_TITLES, input, frozenNow);

      expect(cleared).toBe(input);
    });
  });

  describe('GIVEN a row of cards and a link through one of them', () => {
    it('WHEN the row holds 20 cards THEN cards move', () => {
      const placement = rowOf(20, APART_PX);

      const cleared = clearedOf(placement);

      expect(cleared).not.toBe(placement.positions);
    });

    it('WHEN the row holds 550 cards, past 150,000 order rows, THEN the same positions come back', () => {
      const placement = rowOf(550, APART_PX);

      const cleared = clearedOf(placement);

      expect(cleared).toBe(placement.positions);
    });
  });

  describe('GIVEN a row of 30 overlapping cards and a link through the first', () => {
    it('WHEN the repair sweeps run out before the cards are apart THEN the same positions come back', () => {
      const placement = rowOf(30, OVERLAPPING_PX);

      const cleared = clearedOf(placement);

      expect(cleared).toBe(placement.positions);
    });
  });

  describe.each(LEFT_TITLES)('GIVEN a wide title on %s and a line pushing the right folder toward it', (_, titleWidths) => {
    it('WHEN cleared THEN no card or frame gains a clash', () => {
      const placement = titledOf(titleWidths);

      const cleared = clearedOf(placement);

      expect(newClashesOf(placement, cleared)).toStrictEqual([]);
    });

    it('WHEN cleared THEN the pushed card moved', () => {
      const placement = titledOf(titleWidths);

      const cleared = clearedOf(placement);

      expect(xOf(cleared, 'b')).not.toBe(xOf(placement.positions, 'b'));
    });
  });
});
