import { beforeEach, describe, expect, it } from 'vitest';

import { SvgContext } from './svg-context.ts';
import { FONT_MEASURE_STUB } from '../test/stubs/svg-context.stub.ts';

const countOf = (markup: string, part: string): number => markup.split(part).length - 1;

describe('FEATURE: SvgContext', () => {
  let context: SvgContext;

  beforeEach(() => {
    context = new SvgContext(FONT_MEASURE_STUB);
  });

  const fillSquare = (): void => {
    context.beginPath();
    context.rect(0, 0, 5, 5);
    context.fill();
  };

  describe('GIVEN a context that strokes a line', () => {
    it('WHEN a dashed line is stroked under scale 2 THEN width, dashes and dash offset are twice as long', () => {
      context.scale(2, 2);
      context.lineWidth = 1.5;
      context.lineDashOffset = 3;
      context.setLineDash([4, 2]);
      context.moveTo(0, 0);
      context.lineTo(5, 0);
      context.stroke();

      const markup = context.markup();

      expect(markup).toContain('stroke-dasharray="8 4"');
      expect(markup).toContain('stroke-dashoffset="6"');
      expect(markup).toContain('stroke-width="3"');
    });

    it('WHEN its join and cap are round THEN the stroke names both', () => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.moveTo(0, 0);
      context.lineTo(5, 0);
      context.stroke();

      const markup = context.markup();

      expect(markup).toContain('stroke-linejoin="round"');
      expect(markup).toContain('stroke-linecap="round"');
    });
  });

  describe('GIVEN a context with a line as its current path', () => {
    beforeEach(() => {
      context.moveTo(0, 0);
      context.lineTo(5, 0);
    });

    it.each([
      ['filled', (): void => context.fillRect(10, 10, 5, 5)],
      ['stroked', (): void => context.strokeRect(10, 10, 5, 5)]
    ])('WHEN a rectangle is %s THEN the next stroke still draws the line alone', (_name, drawRectangle) => {
      drawRectangle();
      context.stroke();

      expect(context.markup()).toContain('d="M0 0L5 0"');
    });
  });

  describe('GIVEN a square to fill and stroke', () => {
    it('WHEN it is stroked right after its fill THEN one path carries both paints', () => {
      fillSquare();
      context.stroke();

      expect(context.markup()).toBe(
        '<path d="M0 0L5 0L5 5L0 5Z" fill="rgb(0,0,0)" stroke="rgb(0,0,0)" stroke-width="1" stroke-miterlimit="10"/>'
      );
    });

    it('WHEN fill and stroke have their own alpha THEN the one path carries both opacities', () => {
      context.globalAlpha = 0.25;
      fillSquare();
      context.globalAlpha = 0.5;
      context.stroke();

      const markup = context.markup();

      expect(countOf(markup, '<path ')).toBe(1);
      expect(markup).toContain('fill-opacity="0.25"');
      expect(markup).toContain('stroke-opacity="0.5"');
    });

    it('WHEN it is filled, then stroked twice THEN the second stroke is a path of its own', () => {
      fillSquare();
      context.stroke();
      context.stroke();

      expect(countOf(context.markup(), '<path ')).toBe(2);
    });

    it.each([
      [
        'another path is stroked after its fill',
        (): void => {
          fillSquare();
          context.beginPath();
          context.rect(1, 1, 5, 5);
          context.stroke();
        }
      ],
      [
        'it is filled, then stroked with a gradient',
        (): void => {
          fillSquare();
          context.strokeStyle = context.createLinearGradient(0, 0, 0, 5);
          context.stroke();
        }
      ],
      [
        'a text is written between its fill and its stroke',
        (): void => {
          fillSquare();
          context.fillText('a', 0, 0);
          context.stroke();
        }
      ],
      [
        'it is stroked before its fill',
        (): void => {
          context.rect(0, 0, 5, 5);
          context.stroke();
          context.fill();
        }
      ]
    ])('WHEN %s THEN fill and stroke stay two paths', (_name, draw) => {
      draw();

      const markup = context.markup();

      expect(countOf(markup, '<path ')).toBe(2);
      expect(countOf(markup, 'fill="none"')).toBe(1);
    });
  });

  describe('GIVEN a translucent context', () => {
    it('WHEN a square is filled at alpha 0.25 THEN its opacity is 0.25', () => {
      context.globalAlpha = 0.25;
      fillSquare();

      expect(context.markup()).toContain('opacity="0.25"');
    });
  });

  describe('GIVEN a linear gradient and a moved context', () => {
    it('WHEN a square is filled with it THEN the fill refers to the one definition, which is moved too', () => {
      const gradient = context.createLinearGradient(0, 0, 0, 60);

      context.translate(10, 20);
      context.fillStyle = gradient;
      fillSquare();

      const markup = context.markup();
      const id = /<linearGradient id="([^"]+)"/u.exec(markup)?.[1];

      expect(countOf(markup, '<linearGradient ')).toBe(1);
      expect(markup).toContain(`fill="url(#${id})"`);
      expect(markup).toContain('x1="10" y1="20" x2="10" y2="80"');
    });
  });

  describe('GIVEN a context that erases', () => {
    it('WHEN shapes and text are drawn THEN nothing is recorded', () => {
      context.globalCompositeOperation = 'destination-out';
      fillSquare();
      context.stroke();
      context.fillRect(0, 0, 5, 5);
      context.strokeRect(0, 0, 5, 5);
      context.fillText('a', 0, 0);

      expect(context.markup()).toBe('');
    });

    it('WHEN an area is cleared THEN nothing is recorded', () => {
      context.clearRect(0, 0, 5, 5);

      expect(context.markup()).toBe('');
    });
  });

  describe('GIVEN a context that writes text', () => {
    it('WHEN the font lists codicon THEN that family is used', () => {
      context.font = '12px codicon, Segoe UI';
      context.fillText('a', 0, 0);

      expect(context.usesFamily('codicon')).toBe(true);
    });

    it.each([
      ['another font writes', 'a', '12px Segoe UI'],
      ['codicon is set but writes nothing', '', '12px codicon']
    ])('WHEN %s THEN codicon is not used', (_name, text, font) => {
      context.font = font;
      context.fillText(text, 0, 0);

      expect(context.usesFamily('codicon')).toBe(false);
    });

    it('WHEN a centred bottom-aligned text is written THEN it is anchored in the middle, on its baseline', () => {
      context.font = 'normal 400 12px "Segoe UI"';
      context.textAlign = 'center';
      context.textBaseline = 'bottom';
      context.translate(10, 20);
      context.fillText('a  b', 5, 5);

      expect(context.markup()).toBe(
        '<text x="15" y="21" xml:space="preserve" style="font:normal 400 12px &#34;Segoe UI&#34;" text-anchor="middle" fill="rgb(0,0,0)">a  b</text>'
      );
    });

    it.each([
      ['alphabetic', 20],
      ['bottom', 16],
      ['ideographic', 17],
      ['middle', 23],
      ['hanging', 28],
      ['top', 30]
    ] as const)('WHEN it hangs on its %s line at 20 THEN it stands on the baseline the canvas measures, at %d', (baseline, y) => {
      context.textBaseline = baseline;
      context.fillText('a', 5, 20);

      expect(context.markup()).toContain(`<text x="5" y="${y}" `);
    });

    it('WHEN the context is turned THEN the text carries the unrounded transform', () => {
      context.rotate(Math.PI / 6);
      context.strokeText('a', 5, 5);

      const markup = context.markup();

      expect(markup).toContain(`transform="matrix(${Math.cos(Math.PI / 6)} ${Math.sin(Math.PI / 6)} `);
      expect(markup).toContain('fill="none" stroke="rgb(0,0,0)"');
    });

    it('WHEN a text is measured THEN the real font answers', () => {
      expect(context.measureText('a').width).toBe(30);
    });
  });

  describe('GIVEN a canvas call the picture cannot hold', () => {
    it.each([
      ['drawImage', (): void => context.drawImage()],
      ['clip', (): void => context.clip()],
      ['createPattern', (): void => context.createPattern()],
      ['createRadialGradient', (): void => context.createRadialGradient()]
    ])('WHEN %s is called THEN it throws, and so does the markup for a caller that swallowed it', (name, call) => {
      expect(call).toThrow(`svg export: no ${name} in a recorded graph`);
      expect(() => context.markup()).toThrow(`svg export: no ${name} in a recorded graph`);
    });
  });

  describe('GIVEN a property the recorder does not list', () => {
    it('WHEN it is set THEN nothing throws', () => {
      const setUnlisted = (): unknown => Object.assign(context, { imageSmoothingEnabled: true });

      expect(setUnlisted).not.toThrow();
    });
  });
});
