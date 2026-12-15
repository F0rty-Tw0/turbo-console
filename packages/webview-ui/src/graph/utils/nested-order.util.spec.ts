import type { ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import { leafLayoutOf } from './leaf-layout.util.ts';
import { nestedNodesOf } from './nested-frames.util.ts';
import { orderRowsOf } from './nested-order.util.ts';
import type { Positions } from '../../bridge/common/graph-state.type.ts';
import type { ConstraintList, LeafLayout } from '../common/clear-lines.type.ts';
import { WRAPPER_ID_PREFIX } from '../common/graph.const.ts';
import { compoundNodeOf } from '../test/utils/elk-pack.spec.util.ts';
import { cardOf, placeOf } from '../test/utils/nested-graph.spec.util.ts';

const NO_TITLES: ReadonlyMap<string, number> = new Map();

const A = cardOf('a');

const B = cardOf('b');

const C = cardOf('c');

const ROW: Positions = { a: placeOf(0, 0), b: placeOf(300, 0), c: placeOf(600, 0) };

/** Each row as `<coefficient><card id> … >= <bound>`. */
const rowTextsOf = (layout: LeafLayout, list: ConstraintList): string[] => {
  const textOf = (bound: number, row: number): string => {
    const start = list.starts[row];
    const end = list.starts[row + 1];
    const ids = list.leaves.slice(start, end).map((leaf) => layout.ids[leaf]);
    const coefficients = list.coefficients.slice(start, end);
    const terms = ids.map((id, term) => `${coefficients[term]}${id}`);

    return `${terms.join(' ')} >= ${bound}`;
  };

  return list.bounds.map(textOf);
};

const orderTextsOf = (
  children: ElkNode[],
  positions: Positions,
  titleWidths: ReadonlyMap<string, number>,
  rowsMax = Infinity
): string[] | undefined => {
  const graph = compoundNodeOf('root', children);
  const layout = leafLayoutOf(graph, positions);
  const nodes = nestedNodesOf(graph, layout, titleWidths);
  const list = orderRowsOf(nodes, layout, rowsMax);

  if (list === undefined) return undefined;

  return rowTextsOf(layout, list);
};

describe('FEATURE: nested order rows', () => {
  describe('GIVEN two sibling cards in one row', () => {
    it('WHEN the rows are built THEN one row keeps them 30 + 30 + 20 px apart', () => {
      const rows = orderTextsOf([A, B], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 80']);
    });

    it('WHEN the right card comes first in child order THEN the row still keeps the left card left', () => {
      const rows = orderTextsOf([B, A], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 80']);
    });

    it('WHEN both have the same centre THEN child order decides', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(0, 0) };

      const rows = orderTextsOf([B, A], positions, NO_TITLES);

      expect(rows).toStrictEqual(['1a -1b >= 80']);
    });
  });

  describe('GIVEN two sibling cards whose y-extents do not overlap', () => {
    it('WHEN the rows are built THEN there are none', () => {
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(300, 42) };

      const rows = orderTextsOf([A, B], positions, NO_TITLES);

      expect(rows).toStrictEqual([]);
    });
  });

  describe('GIVEN two sibling folders of one card each, without title widths', () => {
    it('WHEN the rows are built THEN the card row asks 80 + 32 + 32 px and the title row less', () => {
      const left = compoundNodeOf('left', [A]);
      const right = compoundNodeOf('right', [B]);

      const rows = orderTextsOf([left, right], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 144', '1b -1a >= 84']);
    });
  });

  describe('GIVEN a card beside a folder in a folder', () => {
    it('WHEN the rows are built THEN the row adds 32 px for each frame around the right card', () => {
      const inner = compoundNodeOf('inner', [B]);
      const outer = compoundNodeOf('outer', [inner]);

      const rows = orderTextsOf([A, outer], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 144']);
    });
  });

  describe('GIVEN two cards in one row inside a folder', () => {
    it('WHEN the rows are built THEN they are ordered at their own level, without the frame', () => {
      const folder = compoundNodeOf('folder', [A, B]);

      const rows = orderTextsOf([folder], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 80']);
    });
  });

  describe('GIVEN a folder with a 300 px title left of a card', () => {
    it('WHEN the rows are built THEN the title row keeps the card right of the title', () => {
      const left = compoundNodeOf('left', [A]);
      const titleWidths = new Map([['left', 300]]);

      const rows = orderTextsOf([left, B], ROW, titleWidths);

      expect(rows).toContain('1b -1a >= 352');
    });
  });

  describe('GIVEN a 300 px title on a folder one level inside the left folder', () => {
    const titleWidths = new Map([
      ['outer', 20],
      ['inner', 300]
    ]);
    const inner = compoundNodeOf('inner', [A]);

    it('WHEN the rows are built THEN the title row adds the outer frame', () => {
      const outer = compoundNodeOf('outer', [inner]);

      const rows = orderTextsOf([outer, B], ROW, titleWidths);

      expect(rows).toContain('1b -1a >= 384');
    });

    it('WHEN the outer folder is already wider than its title THEN the inner title row is still there', () => {
      const outer = compoundNodeOf('outer', [inner, C]);
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(1200, 0), c: placeOf(800, 0) };

      const rows = orderTextsOf([outer, B], positions, titleWidths);

      expect(rows).toContain('1b -1a >= 384');
    });
  });

  describe('GIVEN a titled folder whose content left edge is set by a card in an inner frame', () => {
    it('WHEN the rows are built THEN the title row is measured from that card, less the inner frame', () => {
      const inner = compoundNodeOf('inner', [A]);
      const outer = compoundNodeOf('outer', [C, inner]);
      const titleWidths = new Map([['outer', 300]]);
      const positions: Positions = { a: placeOf(0, 0), b: placeOf(900, 0), c: placeOf(20, 200) };

      const rows = orderTextsOf([outer, B], positions, titleWidths);

      expect(rows).toContain('1b -1a >= 320');
    });
  });

  describe('GIVEN two wrappers of one card each in one row', () => {
    it('WHEN the rows are built THEN the cards are ordered as siblings', () => {
      const first = compoundNodeOf(`${WRAPPER_ID_PREFIX}0`, [A]);
      const second = compoundNodeOf(`${WRAPPER_ID_PREFIX}1`, [B]);

      const rows = orderTextsOf([first, second], ROW, NO_TITLES);

      expect(rows).toStrictEqual(['1b -1a >= 80']);
    });
  });

  describe('GIVEN three cards in one row, three pairs', () => {
    it('WHEN at most 2 rows may be built THEN none come back', () => {
      const rows = orderTextsOf([A, B, C], ROW, NO_TITLES, 2);

      expect(rows).toBeUndefined();
    });

    it('WHEN at most 3 rows may be built THEN all 3 come back', () => {
      const rows = orderTextsOf([A, B, C], ROW, NO_TITLES, 3);

      expect(rows).toHaveLength(3);
    });
  });
});
