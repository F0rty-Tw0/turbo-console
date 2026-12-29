import cytoscape from 'cytoscape';
import type { Core, EdgeDataDefinition, ElementDefinition } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  MODULE_CIRCULAR_CLASS,
  MODULE_DIR_CLASS,
  MODULE_FILE_CLASS,
  MODULE_LAZY_CLASS,
  MODULE_LINK_CLASS,
  MODULE_TYPE_CLASS
} from '../common/graph-module.const.ts';
import { CARD_MEASURES_STUB } from '../test/stubs/graph-card.stub.ts';
import {
  CANVAS_CIRCULAR_RGB,
  CANVAS_COLORS,
  CANVAS_EDGE_RGB,
  CANVAS_HIGHLIGHTED_RGB,
  CANVAS_SELECTED_RGB,
  CANVAS_SELECTION_FILL_RGB
} from '../test/utils/canvas-elements.spec.util.ts';
import { graphStyleOf } from './graph-style.ts';

const cardOf = (id: string, classes: string): ElementDefinition => {
  const data = { id };
  const card: ElementDefinition = { data, classes };

  return card;
};

const linkOf = (id: string, classes: string): ElementDefinition => {
  const data: EdgeDataDefinition = { id, source: 'file', target: 'dir', count: '2' };
  const link: ElementDefinition = { data, classes: `${MODULE_LINK_CLASS} ${classes}` };

  return link;
};

const ELEMENTS: ElementDefinition[] = [
  cardOf('file', `${MODULE_FILE_CLASS} ${MODULE_CIRCULAR_CLASS}`),
  cardOf('dir', `${MODULE_DIR_CLASS} ${MODULE_CIRCULAR_CLASS}`),
  cardOf('plain', MODULE_FILE_CLASS),
  linkOf('solid', MODULE_CIRCULAR_CLASS),
  linkOf('lazy', `${MODULE_LAZY_CLASS} ${MODULE_CIRCULAR_CLASS}`),
  linkOf('type', `${MODULE_TYPE_CLASS} ${MODULE_CIRCULAR_CLASS}`),
  linkOf('plainLink', '')
];

/** Every state class but `selected`, and none, as a scene drawn with nothing selected has it. */
const UNSELECTED = ['', 'normal', 'highlighted', 'dimmed'];

const CARDS = ['file', 'dir'];

const LINKS = ['solid', 'lazy', 'type'];

describe('FEATURE: circular import marks in the graph stylesheet', () => {
  let cy: Core;

  const stylesOf = (id: string, names: string[]): string[] => {
    const element = cy.getElementById(id);

    return names.map((name) => String(element.style(name)));
  };

  const frameOf = (id: string): string[] => stylesOf(id, ['border-color', 'border-width']);

  const lineOf = (id: string): string[] => stylesOf(id, ['line-color', 'target-arrow-color', 'width', 'text-border-color']);

  beforeEach(() => {
    cy = cytoscape({ headless: true, styleEnabled: true, elements: ELEMENTS });
    cy.style(graphStyleOf(CANVAS_COLORS, 'sans-serif', false, CARD_MEASURES_STUB));
  });

  afterEach(() => {
    cy.destroy();
  });

  describe.each(UNSELECTED)('GIVEN the state class "%s"', (state) => {
    beforeEach(() => {
      cy.elements().addClass(state);
    });

    it.each(CARDS)('WHEN the marked %s card is styled THEN its frame is the circular colour, thicker', (id) => {
      expect(frameOf(id)).toStrictEqual([CANVAS_CIRCULAR_RGB, '1.5px']);
    });

    it.each(LINKS)('WHEN the marked %s link is styled THEN its line, arrow and chip are the circular colour, thicker', (id) => {
      expect(lineOf(id)).toStrictEqual([CANVAS_CIRCULAR_RGB, CANVAS_CIRCULAR_RGB, '1.25px', CANVAS_CIRCULAR_RGB]);
    });
  });

  describe('GIVEN every element selected', () => {
    beforeEach(() => {
      cy.elements().addClass('selected');
    });

    it.each(CARDS)('WHEN the marked %s card is styled THEN it has the selection border and fill', (id) => {
      expect(frameOf(id)).toStrictEqual([CANVAS_SELECTED_RGB, '1.5px']);
      expect(stylesOf(id, ['background-color'])).toStrictEqual([CANVAS_SELECTION_FILL_RGB]);
    });

    it.each(LINKS)('WHEN the marked %s link is styled THEN it reads as a selected link with a plain chip', (id) => {
      expect(lineOf(id)).toStrictEqual([CANVAS_SELECTED_RGB, CANVAS_SELECTED_RGB, '1.5px', CANVAS_EDGE_RGB]);
    });
  });

  describe('GIVEN every element dimmed', () => {
    it.each(['file', 'solid'])('WHEN the marked %s is styled THEN it keeps the dimmed opacity', (id) => {
      cy.elements().addClass('dimmed');

      expect(stylesOf(id, ['opacity'])).toStrictEqual(['0.25']);
    });
  });

  describe('GIVEN every element highlighted', () => {
    beforeEach(() => {
      cy.elements().addClass('highlighted');
    });

    it('WHEN an unmarked card is styled THEN its frame stays the highlight colour', () => {
      expect(stylesOf('plain', ['border-color'])).toStrictEqual([CANVAS_HIGHLIGHTED_RGB]);
    });

    it('WHEN an unmarked link is styled THEN its line stays the highlight colour', () => {
      expect(stylesOf('plainLink', ['line-color'])).toStrictEqual([CANVAS_HIGHLIGHTED_RGB]);
    });
  });

  describe('GIVEN marked links of every import kind', () => {
    it.each([
      ['solid', 'solid'],
      ['lazy', 'dotted'],
      ['type', 'dashed']
    ])('WHEN the %s link is styled THEN its line stays %s', (id, pattern) => {
      expect(stylesOf(id, ['line-style'])).toStrictEqual([pattern]);
    });
  });
});
