import cytoscape from 'cytoscape';
import type { CollectionReturnValue, Core, Css, ElementDefinition, StylesheetJson } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { canvasEdgeOf, canvasNodeOf } from '../test/utils/canvas-elements.spec.util.ts';

type Visibility = {
  readonly a: boolean;
  readonly b: boolean;
  readonly edge: boolean;
};

const OFF_STYLE: Css.Node = { display: 'none' };

const OFF_RULE = { selector: '.off', style: OFF_STYLE };

const STYLE: StylesheetJson = [OFF_RULE];

const EDGE = canvasEdgeOf('a', 'b');

const EDGE_ID = EDGE.data.id ?? '';

const A_DATA = { id: 'a', parent: 'box' };

const B_DATA = { id: 'b', parent: 'box' };

const ALL_SHOWN: Visibility = { a: true, b: true, edge: true };

const ALL_HIDDEN: Visibility = { a: false, b: false, edge: false };

/** A styled headless graph: box `box` holds packages a and b, linked a to b. */
const boxedGraphOf = (): Core => {
  const a: ElementDefinition = { data: A_DATA };
  const b: ElementDefinition = { data: B_DATA };
  const elements = [canvasNodeOf('box'), a, b, EDGE];

  return cytoscape({ headless: true, styleEnabled: true, style: STYLE, elements });
};

/** Reads `visible()` child-first, as the folder history snapshot does, so a cached child answer is never refreshed by a parent read. */
const visibilityOf = (cy: Core): Visibility => {
  const a = cy.$id('a').visible();
  const b = cy.$id('b').visible();
  const edge = cy.$id(EDGE_ID).visible();
  const visibility: Visibility = { a, b, edge };

  return visibility;
};

describe('FEATURE: the cytoscape style cache patch', () => {
  let cy: Core;
  let box: CollectionReturnValue;

  beforeEach(() => {
    cy = boxedGraphOf();
    box = cy.$id('box');
    visibilityOf(cy);
  });

  afterEach(() => {
    cy.destroy();
  });

  describe('GIVEN a box over packages a and b linked a to b, whose visible() was read', () => {
    it('WHEN the box is hidden outside a batch THEN a, b and the link read hidden', () => {
      box.addClass('off');

      expect(visibilityOf(cy)).toStrictEqual(ALL_HIDDEN);
    });

    it('WHEN the box is hidden inside a batch THEN a, b and the link read hidden', () => {
      cy.batch((): void => void box.addClass('off'));

      expect(visibilityOf(cy)).toStrictEqual(ALL_HIDDEN);
    });
  });

  describe('GIVEN the box hidden and the hidden visible() of a, b and the link read', () => {
    beforeEach(() => {
      box.addClass('off');
      box.style('display');
      visibilityOf(cy);
    });

    it('WHEN the box is shown again THEN a, b and the link read visible', () => {
      box.removeClass('off');

      expect(visibilityOf(cy)).toStrictEqual(ALL_SHOWN);
    });

    it('WHEN a moves out of the box THEN a reads visible', () => {
      cy.$id('a').move({ parent: null });

      expect(cy.$id('a').visible()).toBe(true);
    });
  });
});
