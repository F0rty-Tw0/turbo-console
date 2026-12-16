import { beforeEach, describe, expect, it } from 'vitest';

import { SvgContext } from './svg-context.util.ts';
import type { FontMetrics } from '../common/svg-context.type.ts';
import { TEXT_METRICS_STUB } from '../test/stubs/svg-context.stub.ts';

const measure = (): FontMetrics => TEXT_METRICS_STUB;

const countOf = (markup: string, part: string): number => markup.split(part).length - 1;

describe('FEATURE: SvgContext', () => {
  let context: SvgContext;

  beforeEach(() => {
    context = new SvgContext(measure);
  });

  const fillSquare = (): void => {
    context.beginPath();
    context.rect(0, 0, 5, 5);
    context.fill();
  };

  describe('GIVEN a moved and scaled context', () => {
    it('WHEN a square is filled THEN its path goes through the moved and scaled corners', () => {
      context.translate(10, 20);
      context.scale(2, 2);
      fillSquare();

      expect(context.markup()).toContain('d="M10 20L20 20L20 30L10 30Z"');
    });

    it('WHEN the move is restored THEN a later square is at the untranslated place', () => {
      context.save();
      context.translate(10, 20);
      context.restore();
      fillSquare();

      expect(context.markup()).toContain('d="M0 0L5 0L5 5L0 5Z"');
    });

    it('WHEN it is turned a quarter THEN the square turns with it', () => {
      context.rotate(Math.PI / 2);
      fillSquare();

      expect(context.markup()).toContain('d="M0 0L0 5L-5 5L-5 0Z"');
    });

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
  });

  describe('GIVEN saved drawing properties', () => {
    it('WHEN they are restored THEN colour, width and dash are the old ones', () => {
      context.strokeStyle = 'rgb(1,2,3)';
      context.save();
      context.strokeStyle = 'rgb(9,9,9)';
      context.lineWidth = 7;
      context.setLineDash([4, 2]);
      context.restore();
      context.strokeRect(0, 0, 5, 5);

      const markup = context.markup();

      expect(markup).toContain('stroke="rgb(1,2,3)"');
      expect(markup).toContain('stroke-width="1"');
      expect(markup).not.toContain('stroke-dasharray');
    });
  });

  describe('GIVEN a translucent context', () => {
    it('WHEN a square is filled at alpha 0.25 THEN its opacity is 0.25', () => {
      context.globalAlpha = 0.25;
      fillSquare();

      expect(context.markup()).toContain('opacity="0.25"');
    });

    it('WHEN the colour is translucent too THEN both alphas are multiplied', () => {
      context.globalAlpha = 0.5;
      context.fillStyle = 'rgba(10,20,30,0.5)';
      fillSquare();

      expect(context.markup()).toContain('fill="rgb(10,20,30)" fill-opacity="0.25"');
    });
  });

  describe('GIVEN a linear gradient with two stops', () => {
    it('WHEN a square is filled with it THEN the fill refers to the one definition', () => {
      const gradient = context.createLinearGradient(0, 0, 0, 60);

      gradient.addColorStop(0.0375, 'rgba(255,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,255,0.5)');
      context.translate(10, 20);
      context.fillStyle = gradient;
      fillSquare();

      const markup = context.markup();
      const id = /<linearGradient id="([^"]+)"/u.exec(markup)?.[1];

      expect(countOf(markup, '<linearGradient ')).toBe(1);
      expect(markup).toContain(`fill="url(#${id})"`);
      expect(markup).toContain('gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="10" y2="80"');
      expect(markup).toContain('<stop offset="0.0375" stop-color="rgb(255,0,0)"/>');
      expect(markup).toContain('<stop offset="1" stop-color="rgb(0,0,255)" stop-opacity="0.5"/>');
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
