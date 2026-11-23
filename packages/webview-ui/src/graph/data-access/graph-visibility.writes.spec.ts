import cytoscape from 'cytoscape';
import type { Core } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { showOnly } from './graph-visibility.ts';
import { CANVAS_ELEMENTS } from '../test/utils/canvas-elements.spec.util.ts';
import { restyledIdsDuring, styleEventsDuring } from '../test/utils/style-events.spec.util.ts';

const ALL_IDS: ReadonlySet<string> = new Set(['a', 'b', 'c', '__proto__']);

const A_AND_B: ReadonlySet<string> = new Set(['a', 'b']);

const ONLY_A: ReadonlySet<string> = new Set(['a']);

describe('FEATURE: the display writes of showOnly', () => {
  let cy: Core;

  beforeEach(() => {
    cy = cytoscape({ headless: true, styleEnabled: true, elements: CANVAS_ELEMENTS });
  });

  afterEach(() => {
    cy.destroy();
  });

  describe('GIVEN a graph of four nodes none of which was ever hidden', () => {
    it('WHEN every name is shown THEN no node emits style', () => {
      const writes = styleEventsDuring(cy, (): void => showOnly(cy, ALL_IDS));

      expect(writes).toBe(0);
    });
  });

  describe('GIVEN a graph of four nodes shown once with a and b', () => {
    beforeEach(() => {
      showOnly(cy, A_AND_B);
    });

    it('WHEN the same set is shown again THEN no node emits style', () => {
      const writes = styleEventsDuring(cy, (): void => showOnly(cy, A_AND_B));

      expect(writes).toBe(0);
    });

    it('WHEN only b changes from shown to hidden THEN only b emits style', () => {
      const restyled = restyledIdsDuring(cy, (): void => showOnly(cy, ONLY_A));

      expect(restyled).toStrictEqual(['b']);
    });
  });
});
