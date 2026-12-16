import cytoscape from 'cytoscape';
import type { Core, ElementDefinition } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { svgOf } from './graph-svg.ts';
import { PACKAGE_GLYPH } from '../common/graph-glyph.const.ts';
import { TEXT_METRICS_STUB } from '../test/stubs/svg-context.stub.ts';

type Draw = (context: CanvasRenderingContext2D, elements: unknown) => void;

/** The renderer members the export reads, and whether Path2D was on at each draw. */
type FakeRenderer = {
  readonly drawElements: Draw;
  readonly getCachedZSortedEles: () => unknown;
  readonly path2dEnabled: (isOn?: boolean) => boolean;
  /** What Cytoscape itself calls when a style changes or a box is measured. */
  readonly notify: () => void;
  readonly recalculateRenderedStyle: () => void;
  readonly drawnWithPath2d: () => boolean[];
};

const SORTED = ['sorted elements'];

const ICON_FONT = 'AAEC';

const BOX_STYLE = { width: 100, height: 40 };

const STYLE = [{ selector: 'node', style: BOX_STYLE }];

const NODE_DATA = { id: 'a' };

const NODE_POSITION = { x: 10, y: 20 };

const ELEMENTS: ElementDefinition[] = [{ data: NODE_DATA, position: NODE_POSITION }];

/** A renderer that draws with `draw` and keeps the Path2D switch as Cytoscape's does; the switch starts at `isOnAtStart`. */
const rendererOf = (draw: Draw, isOnAtStart: boolean): FakeRenderer => {
  const drawnWith: boolean[] = [];
  let isEnabled = isOnAtStart;
  const path2dEnabled = (isOn?: boolean): boolean => {
    isEnabled = isOn ?? isEnabled;

    return isEnabled;
  };
  const drawElements: Draw = (context, elements) => {
    drawnWith.push(isEnabled);
    draw(context, elements);
  };
  const renderer: FakeRenderer = {
    drawElements,
    getCachedZSortedEles: () => SORTED,
    path2dEnabled,
    notify: () => undefined,
    recalculateRenderedStyle: () => undefined,
    drawnWithPath2d: () => drawnWith
  };

  return renderer;
};

const drawSquare: Draw = (context) => context.fillRect(0, 0, 5, 5);

const drawIcon: Draw = (context) => {
  context.font = '12px codicon, Segoe UI';
  context.fillText(PACKAGE_GLYPH, 0, 0);
};

const drawWord: Draw = (context) => {
  context.font = '12px Segoe UI';
  context.fillText('build', 0, 0);
};

const failToDraw: Draw = () => {
  throw new Error('draw failed');
};

/** Cytoscape's own image draw catches what the canvas throws and only warns. */
const swallowImage: Draw = (context) => {
  const { drawImage } = context;

  try {
    Reflect.apply(drawImage, context, []);
  } catch {
    context.fillRect(0, 0, 5, 5);
  }
};

describe('FEATURE: svgOf', () => {
  let cy: Core;

  beforeEach(() => {
    const context = { font: '', measureText: (): unknown => TEXT_METRICS_STUB };
    const canvas = { getContext: (): unknown => context };

    vi.stubGlobal('document', { createElement: (): unknown => canvas });
    cy = cytoscape({ headless: true, styleEnabled: true, style: STYLE, elements: ELEMENTS });
  });

  afterEach(() => {
    cy.destroy();
    vi.unstubAllGlobals();
  });

  const useRenderer = (draw: Draw, isOnAtStart = true): FakeRenderer => {
    const fake = rendererOf(draw, isOnAtStart);

    Object.assign(cy, { renderer: (): unknown => fake });

    return fake;
  };

  describe('GIVEN one drawn node', () => {
    it('WHEN the graph is written THEN the document starts with the namespace and has the size of the visible box', () => {
      useRenderer(drawSquare);

      const { x1, y1, w, h } = cy.elements(':visible').boundingBox();
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(
        svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x1} ${y1} ${w} ${h}" width="${w}" height="${h}">`)
      ).toBe(true);
    });

    it('WHEN the graph is written THEN the background fills that box before the drawing', () => {
      useRenderer(drawSquare);

      const { x1, y1, w, h } = cy.elements(':visible').boundingBox();
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);
      const [, body] = svg.split(/^<svg [^>]+>/u);

      expect(body).toBe(
        `<rect x="${x1}" y="${y1}" width="${w}" height="${h}" fill="#1e1e1e"/><path d="M0 0L5 0L5 5L0 5Z" fill="rgb(0,0,0)"/></svg>`
      );
    });

    it('WHEN the graph is written THEN the renderer draws its own sorted elements', () => {
      const draw = vi.fn<Draw>();

      useRenderer(draw);
      svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(draw).toHaveBeenCalledExactlyOnceWith(expect.anything(), SORTED);
    });
  });

  describe('GIVEN a background with characters XML reserves', () => {
    it('WHEN the graph is written THEN they are escaped', () => {
      useRenderer(drawSquare);

      expect(svgOf(cy, 'a"<b', ICON_FONT)).toContain('fill="a&#34;&#60;b"/>');
    });
  });

  describe('GIVEN a label with an icon', () => {
    it('WHEN the graph is written THEN the icon font is in the file once', () => {
      useRenderer(drawIcon);

      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(svg.split('@font-face')).toHaveLength(2);
      expect(svg).toContain(`font-family:codicon;src:url(data:font/ttf;base64,${ICON_FONT})`);
    });
  });

  describe('GIVEN labels without icons', () => {
    it('WHEN the graph is written THEN the icon font is left out', () => {
      useRenderer(drawWord);

      expect(svgOf(cy, '#1e1e1e', ICON_FONT)).not.toContain('@font-face');
    });
  });

  describe.each([
    ['on', true],
    ['off', false]
  ])('GIVEN a canvas with Path2D %s', (_name, isOnAtStart) => {
    it('WHEN the graph is written THEN it is drawn without Path2D, and the canvas has its old setting back', () => {
      const fake = useRenderer(drawSquare, isOnAtStart);

      svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(fake.drawnWithPath2d()).toStrictEqual([false]);
      expect(fake.path2dEnabled()).toBe(isOnAtStart);
    });

    it('WHEN the drawing throws THEN the error comes out, and the canvas has its old setting back', () => {
      const fake = useRenderer(failToDraw, isOnAtStart);

      expect(() => svgOf(cy, '#1e1e1e', ICON_FONT)).toThrow('draw failed');
      expect(fake.path2dEnabled()).toBe(isOnAtStart);
    });
  });

  describe('GIVEN a renderer that swallows the refused image', () => {
    it('WHEN the graph is written THEN it still throws', () => {
      useRenderer(swallowImage);

      expect(() => svgOf(cy, '#1e1e1e', ICON_FONT)).toThrow('svg export: no drawImage in a recorded graph');
    });
  });

  describe('GIVEN a renderer without the private draw calls', () => {
    it('WHEN the graph is written THEN it throws', () => {
      expect(() => svgOf(cy, '#1e1e1e', ICON_FONT)).toThrow('svg export: the renderer cannot draw into a given context');
    });
  });
});
