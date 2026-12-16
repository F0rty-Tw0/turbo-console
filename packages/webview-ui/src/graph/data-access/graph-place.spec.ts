import type { Core } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { setBoxes } from './graph-boxes.ts';
import { centresOf, moveNodes, placeNodes } from './graph-place.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { boxedCyMock } from '../test/mocks/folder-boxes.mock.ts';
import { BOX_GROUPS_STUB } from '../test/stubs/folder-boxes.stub.ts';

const A_AT: Position = { x: 10, y: 20 };

const B_AT: Position = { x: 30, y: 40 };

const C_AT: Position = { x: 50, y: 60 };

const D_AT: Position = { x: 70, y: 80 };

const ORIGIN: Position = { x: 0, y: 0 };

const PLACED: Positions = { a: A_AT, b: B_AT, c: C_AT, d: D_AT };

const PLACED_IDS = ['a', 'b', 'c', 'd'];

const BOXED_IDS = ['a', 'b'];

/** Two packages, one whose name is no plain object key. */
const PAIR_IDS = ['a', '__proto__'];

const PAIR_CENTRES: [string, Position][] = [
  ['__proto__', ORIGIN],
  ['a', A_AT]
];

const BOX_AT: Position = { x: 900, y: 900 };

describe('FEATURE: reading and moving node centres', () => {
  let cy: Core;

  beforeEach(() => {
    cy = boxedCyMock();
    setBoxes(cy, BOX_GROUPS_STUB);
  });

  afterEach(() => {
    cy.destroy();
  });

  describe('GIVEN boxes and positions for four packages', () => {
    it('WHEN they are placed THEN the packages sit at their positions', () => {
      placeNodes(cy, PLACED);

      const centres = PLACED_IDS.map((id: string): Position => cy.getElementById(id).position());

      expect(centres).toStrictEqual([A_AT, B_AT, C_AT, D_AT]);
    });

    it('WHEN they are placed THEN the package named __proto__, unplaced, goes to the origin', () => {
      placeNodes(cy, PLACED);

      expect(cy.getElementById('__proto__').position()).toStrictEqual(ORIGIN);
    });

    it('WHEN a position is offered under a box id THEN the packages still sit at their positions', () => {
      placeNodes(cy, { ...PLACED, '\u0001apps': BOX_AT });

      const centres = BOXED_IDS.map((id: string): Position => cy.getElementById(id).position());

      expect(centres).toStrictEqual([A_AT, B_AT]);
    });
  });

  describe('GIVEN the four packages placed', () => {
    beforeEach(() => {
      placeNodes(cy, PLACED);
    });

    it('WHEN the centres of a and __proto__ are read THEN each is listed under its own id', () => {
      const nodes = cy.nodes().filter((node) => PAIR_IDS.includes(node.id()));

      const centres = centresOf(nodes);

      expect(new Map(Object.entries(centres))).toStrictEqual(new Map(PAIR_CENTRES));
    });

    it('WHEN only a is moved, with a position for b too, THEN b stays', () => {
      moveNodes(cy.$id('a'), { a: C_AT, b: D_AT });

      const centres = BOXED_IDS.map((id: string): Position => cy.getElementById(id).position());

      expect(centres).toStrictEqual([C_AT, B_AT]);
    });

    it('WHEN a is moved with no position of its own THEN it goes to the origin', () => {
      moveNodes(cy.$id('a'), {});

      expect(cy.$id('a').position()).toStrictEqual(ORIGIN);
    });
  });
});
