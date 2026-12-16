import type { Core, ExportStringOptions } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { setBoxes } from './graph-boxes.ts';
import { exportImageOf } from './graph-export.ts';
import type { GraphImage } from '../common/graph-image.type.ts';
import { boxedCyMock } from '../test/mocks/folder-boxes.mock.ts';
import { BOX_GROUPS_STUB, BOX_IDS_STUB } from '../test/stubs/folder-boxes.stub.ts';
import { styleTextOf } from '../test/utils/folder-boxes.spec.util.ts';

const BG = '#1f1f1f';

const ICON_FONT = 'AAEC';

const MAX_PX = 4096;

const UMBRELLA_ID = 'web#build';

const UMBRELLA_DATA = { id: UMBRELLA_ID, name: 'build', countsText: '3 files' };

const FOLDER_ID = 'libs';

const FOLDER_DATA = { id: FOLDER_ID, label: 'libs\n4 packages', width: 180, height: 56 };

/** Three boxes, a collapsed folder and an umbrella: every kind of node an export draws differently. */
const MARKED_IDS = [...BOX_IDS_STUB, FOLDER_ID, UMBRELLA_ID];

const ALL_MARKED = MARKED_IDS.map((): boolean => true);

const NONE_MARKED = MARKED_IDS.map((): boolean => false);

type PngSeen = {
  readonly options: ExportStringOptions | undefined;
  readonly classes: boolean[];
  readonly labels: string[];
  readonly width: number;
  readonly height: number;
  readonly umbrellaExporting: boolean;
};

const EMPTY_SEEN: PngSeen = { options: undefined, classes: [], labels: [], width: 0, height: 0, umbrellaExporting: false };

const hasExportingClass = (cy: Core, id: string): boolean => cy.getElementById(id).hasClass('exporting');

const labelOf = (cy: Core, id: string): string => styleTextOf(cy, id, 'label');

const classesOf = (cy: Core): boolean[] => BOX_IDS_STUB.map((id: string): boolean => hasExportingClass(cy, id));

const marksOf = (cy: Core): boolean[] => MARKED_IDS.map((id: string): boolean => hasExportingClass(cy, id));

const labelsOf = (cy: Core): string[] => BOX_IDS_STUB.map((id: string): string => labelOf(cy, id));

/** `cy.png` is overloaded, so `vi.spyOn` types it by its last overload; a typed stub takes its place and records the graph as each call sees it. */
const stubPng = (cy: Core, result: string): PngSeen[] => {
  const seen: PngSeen[] = [];
  const png = (options?: ExportStringOptions): string => {
    const { w, h } = cy.elements(':visible').boundingBox();
    const umbrellaExporting = hasExportingClass(cy, UMBRELLA_ID);
    const call: PngSeen = { options, classes: classesOf(cy), labels: labelsOf(cy), width: w, height: h, umbrellaExporting };

    seen.push(call);

    return result;
  };

  Object.assign(cy, { png });

  return seen;
};

const throwingDraw = (): string => {
  throw new Error('boom');
};

/** Both ways out of the graph go through `draw`: `cy.png`, and the renderer the SVG export draws with. */
const stubDraw = (cy: Core, draw: () => string): void => {
  const renderer = {
    drawElements: draw,
    getCachedZSortedEles: (): unknown => null,
    path2dEnabled: (): boolean => true,
    notify: (): undefined => undefined,
    recalculateRenderedStyle: (): undefined => undefined
  };

  Object.assign(cy, { png: draw, renderer: () => renderer });
};

/** The document of an SVG image, empty for a PNG. */
const svgTextOf = (image: GraphImage): string => (image.format === 'svg' ? image.svg : '');

const callOf = (seen: PngSeen[], index: number): PngSeen => seen[index] ?? EMPTY_SEEN;

const movePackage = (cy: Core, id: string, x: number, y: number): void => {
  cy.getElementById(id).position({ x, y });
};

/** Moves `c`, the rightmost package, until the graph is `width` wide. */
const widenTo = (cy: Core, width: number): void => {
  const { w } = cy.elements(':visible').boundingBox();

  cy.getElementById('c').shift({ x: width - w, y: 0 });
};

/** Moves `d`, the lowest package, until the graph is `height` tall. */
const heightenTo = (cy: Core, height: number): void => {
  const { h } = cy.elements(':visible').boundingBox();

  cy.getElementById('d').shift({ x: 0, y: height - h });
};

describe('FEATURE: exportImageOf', () => {
  let cy: Core;

  beforeEach(() => {
    cy = boxedCyMock();
    setBoxes(cy, BOX_GROUPS_STUB);
  });

  afterEach(() => {
    cy.destroy();
  });

  describe('GIVEN a graph with three folder boxes', () => {
    it('WHEN exporting THEN every box has the class during the call and none after', () => {
      const seen = stubPng(cy, 'AAAA');

      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(callOf(seen, 0).classes).toStrictEqual([true, true, true]);
      expect(classesOf(cy)).toStrictEqual([false, false, false]);
    });

    it('WHEN cy.png throws THEN the error propagates and no box keeps the class', () => {
      Object.assign(cy, { png: throwingDraw });

      expect(() => exportImageOf(cy, BG, 1, ICON_FONT)).toThrow('boom');
      expect(classesOf(cy)).toStrictEqual([false, false, false]);
    });

    it('WHEN exporting THEN each box label equals its folder title', () => {
      const seen = stubPng(cy, 'AAAA');

      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(callOf(seen, 0).labels).toStrictEqual(['(root)', 'apps', 'packages']);
      expect(labelsOf(cy)).toStrictEqual(['', '', '']);
    });

    it('WHEN exporting THEN the options are output base64, full true, the bg, and no maxWidth or maxHeight', () => {
      const seen = stubPng(cy, 'AAAA');

      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(callOf(seen, 0).options).toStrictEqual({ output: 'base64', full: true, scale: 2, bg: BG });
    });

    it('WHEN a collapsed folder node is exported THEN its label is drawn during the call and blank again after', () => {
      const position = { x: 0, y: 0 };
      const drawn: string[] = [];
      const png = (): string => {
        drawn.push(labelOf(cy, FOLDER_ID));

        return 'AAAA';
      };

      cy.add({ group: 'nodes', data: FOLDER_DATA, classes: 'folder-node', position });
      Object.assign(cy, { png });
      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(drawn).toStrictEqual(['libs\n4 packages']);
      expect(labelOf(cy, FOLDER_ID)).toBe('');
    });

    it('WHEN cy.png returns a string THEN it is the PNG image, unchanged', () => {
      stubPng(cy, 'iVBORw0KGgo=');

      expect(exportImageOf(cy, BG, 1, ICON_FONT)).toStrictEqual({ format: 'png', png: 'iVBORw0KGgo=' });
    });
  });

  describe('GIVEN a graph with an umbrella task', () => {
    beforeEach(() => {
      cy.add({ group: 'nodes', data: UMBRELLA_DATA, classes: 'task atom-umbrella' });
    });

    it('WHEN exporting THEN the umbrella carries the exporting class during cy.png', () => {
      const seen = stubPng(cy, 'PNG');

      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(callOf(seen, 0).umbrellaExporting).toBe(true);
    });

    it('WHEN exporting THEN the umbrella loses the exporting class after cy.png', () => {
      stubPng(cy, 'PNG');

      exportImageOf(cy, BG, 1, ICON_FONT);

      expect(hasExportingClass(cy, UMBRELLA_ID)).toBe(false);
    });

    it('WHEN cy.png throws THEN the umbrella loses the exporting class', () => {
      Object.assign(cy, { png: throwingDraw });

      expect(() => exportImageOf(cy, BG, 1, ICON_FONT)).toThrow('boom');
      expect(hasExportingClass(cy, UMBRELLA_ID)).toBe(false);
    });
  });

  describe('GIVEN a graph under 2048 graph px wide and tall', () => {
    it('WHEN the ratio is 1 THEN scale is 2, and at ratio 2 it is 1', () => {
      const seen = stubPng(cy, 'AAAA');

      exportImageOf(cy, BG, 1, ICON_FONT);
      exportImageOf(cy, BG, 2, ICON_FONT);

      const scales = seen.map((call: PngSeen): number | undefined => call.options?.scale);

      expect(callOf(seen, 0).width).toBeLessThan(2048);
      expect(callOf(seen, 0).height).toBeLessThan(2048);
      expect(scales).toStrictEqual([2, 1]);
    });
  });

  describe('GIVEN a graph 3000 graph px wide', () => {
    it('WHEN exporting THEN it is a PNG at scale 4096 / 3000', () => {
      widenTo(cy, 3000);

      const seen = stubPng(cy, 'AAAA');
      const image = exportImageOf(cy, BG, 1, ICON_FONT);

      expect(image.format).toBe('png');
      expect(callOf(seen, 0).options?.scale).toBe(MAX_PX / 3000);
    });
  });

  describe('GIVEN a graph with a side at the 4096 px limit', () => {
    it.each([
      { name: '4096 wide', resize: widenTo, side: 4096, ratio: 1, format: 'png' },
      { name: '4096 wide', resize: widenTo, side: 4096, ratio: 2, format: 'png' },
      { name: '4096.4 wide', resize: widenTo, side: 4096.4, ratio: 1, format: 'svg' },
      { name: '4096.4 wide', resize: widenTo, side: 4096.4, ratio: 2, format: 'svg' },
      { name: '4096 tall', resize: heightenTo, side: 4096, ratio: 1, format: 'png' },
      { name: '4096 tall', resize: heightenTo, side: 4096, ratio: 2, format: 'png' },
      { name: '4096.4 tall', resize: heightenTo, side: 4096.4, ratio: 1, format: 'svg' },
      { name: '4096.4 tall', resize: heightenTo, side: 4096.4, ratio: 2, format: 'svg' }
    ])('WHEN it is $name at ratio $ratio THEN it is exported as $format', ({ resize, side, ratio, format }) => {
      resize(cy, side);
      stubDraw(cy, () => 'AAAA');

      expect(exportImageOf(cy, BG, ratio, ICON_FONT).format).toBe(format);
    });
  });

  describe('GIVEN a graph over 8000 graph px wide', () => {
    it('WHEN the ratio is 2 THEN it is an SVG of the whole graph on the bg', () => {
      movePackage(cy, 'c', 9000, 0);

      const { w } = cy.elements(':visible').boundingBox();

      stubDraw(cy, () => 'AAAA');

      const image = exportImageOf(cy, BG, 2, ICON_FONT);

      expect(w).toBeGreaterThan(8000);
      expect(svgTextOf(image)).toContain(` width="${w}" `);
      expect(svgTextOf(image)).toContain(`fill="${BG}"`);
    });
  });

  describe('GIVEN a graph over 8000 graph px tall', () => {
    it('WHEN the ratio is 1 THEN it is an SVG of the whole graph', () => {
      movePackage(cy, 'd', 250, 9000);

      const { h } = cy.elements(':visible').boundingBox();

      stubDraw(cy, () => 'AAAA');

      const image = exportImageOf(cy, BG, 1, ICON_FONT);

      expect(h).toBeGreaterThan(8000);
      expect(svgTextOf(image)).toContain(` height="${h}">`);
    });
  });

  describe.each([
    { format: 'png', width: 3000 },
    { format: 'svg', width: 5000 }
  ])('GIVEN boxes, a collapsed folder and an umbrella in a graph exported as $format', ({ format, width }) => {
    beforeEach(() => {
      cy.add({ group: 'nodes', data: FOLDER_DATA, classes: 'folder-node' });
      cy.add({ group: 'nodes', data: UMBRELLA_DATA, classes: 'task atom-umbrella' });
      widenTo(cy, width);
    });

    it('WHEN exporting THEN each carries the exporting class while it draws and not after', () => {
      const seen: boolean[][] = [];

      stubDraw(cy, () => {
        seen.push(marksOf(cy));

        return 'AAAA';
      });

      expect(exportImageOf(cy, BG, 1, ICON_FONT).format).toBe(format);
      expect(seen).toStrictEqual([ALL_MARKED]);
      expect(marksOf(cy)).toStrictEqual(NONE_MARKED);
    });

    it('WHEN drawing throws THEN the error propagates and none keeps the exporting class', () => {
      stubDraw(cy, throwingDraw);

      expect(() => exportImageOf(cy, BG, 1, ICON_FONT)).toThrow('boom');
      expect(marksOf(cy)).toStrictEqual(NONE_MARKED);
    });
  });
});
