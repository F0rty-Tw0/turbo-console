import cytoscape from 'cytoscape';
import type { Core, ElementDefinition } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PACKAGE_GLYPH } from '../common/graph-glyph.const.ts';
import type { FontMetrics } from '../common/svg-context.type.ts';
import type { GraphRendererMock, RendererDraw } from '../test/common/graph-renderer.type.ts';
import { graphRendererMock } from '../test/mocks/graph-renderer.mock.ts';
import { FONT_MEASURE_STUB } from '../test/stubs/svg-context.stub.ts';
import { svgOf } from './graph-svg.ts';

type FontSetting = Pick<CanvasRenderingContext2D, 'font' | 'textBaseline'>;

type TextMeasuring = {
  readonly measureText: (text: string) => FontMetrics;
};

/** The canvas members a text is measured with. */
type FakeContext = FontSetting & TextMeasuring;

const ICON_FONT = 'AAEC';

const BOX_STYLE = { width: 100, height: 40 };

const STYLE = [{ selector: 'node', style: BOX_STYLE }];

const NODE_DATA = { id: 'a' };

const NODE_POSITION = { x: 10, y: 20 };

/** Beside the first node, so the box around both has a fraction of a px on each side. */
const OFF_GRID_DATA = { id: 'b' };

const OFF_GRID_POSITION = { x: 30.3, y: 50.4 };

const ELEMENTS: ElementDefinition[] = [{ data: NODE_DATA, position: NODE_POSITION }];

const drawSquare: RendererDraw = (context) => context.fillRect(0, 0, 5, 5);

const drawIcon: RendererDraw = (context) => {
  context.font = '12px codicon, Segoe UI';
  context.fillText(PACKAGE_GLYPH, 0, 0);
};

const drawWord: RendererDraw = (context) => {
  context.font = '12px Segoe UI';
  context.fillText('build', 0, 0);
};

const drawHungWords: RendererDraw = (context) => {
  context.font = '12px Segoe UI';
  context.textBaseline = 'bottom';
  context.fillText('low', 0, 20);
  context.textBaseline = 'top';
  context.fillText('high', 0, 20);
};

const failToDraw: RendererDraw = () => {
  throw new Error('draw failed');
};

/** Cytoscape's own image draw catches what the canvas throws and only warns. */
const swallowImage: RendererDraw = (context) => {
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
    const context: FakeContext = {
      font: '',
      textBaseline: 'alphabetic',
      measureText: (text: string): FontMetrics => FONT_MEASURE_STUB(text, context.font, context.textBaseline)
    };
    const canvas = { getContext: (): unknown => context };

    vi.stubGlobal('document', { createElement: (): unknown => canvas });
    cy = cytoscape({ headless: true, styleEnabled: true, style: STYLE, elements: ELEMENTS });
  });

  afterEach(() => {
    cy.destroy();
    vi.unstubAllGlobals();
  });

  const useRenderer = (draw: RendererDraw, isOnAtStart = true): GraphRendererMock => {
    const fake = graphRendererMock(draw, isOnAtStart);

    Object.assign(cy, { renderer: (): unknown => fake });

    return fake;
  };

  describe('GIVEN one drawn node', () => {
    it('WHEN the graph is written THEN the document starts with the namespace, at 0 0, with the size of the visible box', () => {
      useRenderer(drawSquare);

      const { w, h } = cy.elements(':visible').boundingBox();
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`)).toBe(true);
    });

    it('WHEN the graph is written THEN the background fills that box before the drawing, which starts at its corner', () => {
      useRenderer(drawSquare);

      const { x1, y1, w, h } = cy.elements(':visible').boundingBox();
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);
      const [, body] = svg.split(/^<svg [^>]+>/u);
      const [left, top] = [-x1, -y1];
      const square = `M${left} ${top}L${left + 5} ${top}L${left + 5} ${top + 5}L${left} ${top + 5}Z`;

      expect(body).toBe(`<rect x="0" y="0" width="${w}" height="${h}" fill="#1e1e1e"/><path d="${square}" fill="rgb(0,0,0)"/></svg>`);
    });

    it('WHEN the graph is written THEN the renderer draws its own sorted elements', () => {
      const draw = vi.fn<RendererDraw>();

      const fake = useRenderer(draw);

      svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(draw).toHaveBeenCalledExactlyOnceWith(expect.anything(), fake.getCachedZSortedEles());
    });
  });

  describe('GIVEN a visible box with a fraction of a px on each side', () => {
    it('WHEN the graph is written THEN the document and its background have the next whole size, so no viewer stretches it', () => {
      useRenderer(drawSquare);
      cy.add({ data: OFF_GRID_DATA, position: OFF_GRID_POSITION });

      const { w, h } = cy.elements(':visible').boundingBox();
      const [width, height] = [Math.ceil(w), Math.ceil(h)];
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(Number.isInteger(w) || Number.isInteger(h)).toBe(false);
      expect(svg).toContain(` viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`);
      expect(svg).toContain(`<rect x="0" y="0" width="${width}" height="${height}" fill="#1e1e1e"/>`);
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

  describe('GIVEN one label hung on its bottom line and one on its top line', () => {
    it('WHEN the graph is written THEN each stands on the baseline the canvas measures for its own line', () => {
      useRenderer(drawHungWords);

      const { x1, y1 } = cy.elements(':visible').boundingBox();
      const svg = svgOf(cy, '#1e1e1e', ICON_FONT);

      expect(svg).toContain(`<text x="${-x1}" y="${16 - y1}" `);
      expect(svg).toContain(`<text x="${-x1}" y="${30 - y1}" `);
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
