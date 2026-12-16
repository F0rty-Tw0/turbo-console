import cytoscape from 'cytoscape';
import type { CollectionReturnValue, Core, ElementDefinition } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { exportLabelOf, probeExportOf } from './graph-probe-export.ts';
import type { ProbeExport } from '../common/graph-probe-titles.type.ts';
import { EXPORTING_CLASS, FOLDER_NODE_CLASS } from '../common/graph.const.ts';
import { PROBE_EXPORT_SOURCE_STUB } from '../test/stubs/graph-probe.stub.ts';

const COUNTS_TEXT = '10 files · 3 cached · 1 failed';

const UMBRELLA_DATA = { id: 'u', label: 'e2e-ci', countsText: COUNTS_TEXT };

const FOLDER_DATA = { id: 'f', label: 'src' };

const ELEMENTS: ElementDefinition[] = [{ data: UMBRELLA_DATA }];

const NAME_LABEL = { label: 'data(label)' };

const COUNTS_LABEL = { label: 'data(countsText)' };

/** Style rules: the node draws its name, and its counts while it is classed `exporting`. */
const STYLE = [
  { selector: 'node', style: NAME_LABEL },
  { selector: `node.${EXPORTING_CLASS}`, style: COUNTS_LABEL }
];

describe('FEATURE: graph-probe-export', () => {
  let cy: Core;

  beforeEach(() => {
    cy = cytoscape({ headless: true, styleEnabled: true, style: STYLE, elements: ELEMENTS });
  });

  afterEach(() => {
    cy.destroy();
  });

  describe('GIVEN an umbrella node', () => {
    it("WHEN its export label is read THEN it is the exporting rule's label", () => {
      const label = exportLabelOf(cy, 'u');

      expect(label).toBe(COUNTS_TEXT);
    });

    it('WHEN its export label is read THEN the exporting class is gone after', () => {
      exportLabelOf(cy, 'u');

      expect(cy.getElementById('u').hasClass(EXPORTING_CLASS)).toBe(false);
    });
  });

  describe('GIVEN the read throws', () => {
    it('WHEN it does THEN the class is still removed', () => {
      const node = cy.getElementById('u');

      vi.spyOn(node, 'style').mockImplementation(() => {
        throw new Error('style read failed');
      });

      expect(() => exportLabelOf(cy, 'u')).toThrow('style read failed');
      expect(node.hasClass(EXPORTING_CLASS)).toBe(false);
    });
  });

  describe('GIVEN a folder node and a device pixel ratio of 2', () => {
    let exportReads: ProbeExport;
    let folder: CollectionReturnValue;

    beforeEach(() => {
      vi.stubGlobal('window', { devicePixelRatio: 2 });
      folder = cy.add({ data: FOLDER_DATA, classes: FOLDER_NODE_CLASS });
      exportReads = probeExportOf({ cy: () => cy }, PROBE_EXPORT_SOURCE_STUB);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('WHEN the graph is read as PNG THEN it is drawn at scale 1 with the export labels on', () => {
      const png = vi.fn((): string => `${folder.hasClass(EXPORTING_CLASS)}`);

      Object.assign(cy, { png });

      expect(exportReads.exportPngAtOne()).toBe('true');
      expect(png).toHaveBeenCalledExactlyOnceWith({ output: 'base64', full: true, scale: 0.5, bg: '#1f1f1f' });
      expect(folder.hasClass(EXPORTING_CLASS)).toBe(false);
    });

    it('WHEN the graph is read as SVG THEN the export labels are on while it draws and off after', () => {
      const seen: boolean[] = [];
      const renderer = {
        drawElements: (): number => seen.push(folder.hasClass(EXPORTING_CLASS)),
        getCachedZSortedEles: (): unknown => seen,
        path2dEnabled: (): boolean => true,
        notify: (): undefined => undefined,
        recalculateRenderedStyle: (): undefined => undefined
      };

      Object.assign(cy, { renderer: () => renderer });

      expect(exportReads.exportSvg()).toContain('fill="#1f1f1f"');
      expect(seen).toStrictEqual([true]);
      expect(folder.hasClass(EXPORTING_CLASS)).toBe(false);
    });
  });
});
