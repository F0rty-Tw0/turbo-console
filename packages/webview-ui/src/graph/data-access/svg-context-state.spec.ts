import { beforeEach, describe, expect, it } from 'vitest';

import { SvgContext } from './svg-context.ts';
import { FONT_METRICS_STUB } from '../test/stubs/svg-context.stub.ts';

describe('FEATURE: SvgContextState', () => {
  let context: SvgContext;

  beforeEach(() => {
    context = new SvgContext(() => FONT_METRICS_STUB);
  });

  const fillSquare = (): void => {
    context.beginPath();
    context.rect(0, 0, 5, 5);
    context.fill();
  };

  describe('GIVEN a transformed context', () => {
    it('WHEN a square is filled after a move and a scale THEN its path goes through the moved and scaled corners', () => {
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

    it('WHEN they are restored THEN line ends, corners and dash offset are the old ones', () => {
      context.setLineDash([4, 2]);
      context.save();
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineDashOffset = 3;
      context.restore();
      context.strokeRect(0, 0, 5, 5);

      expect(context.markup()).toContain('stroke-miterlimit="10" stroke-dasharray="4 2" stroke-dashoffset="0"/>');
    });

    it('WHEN they are restored THEN a square is filled in the old colour, opaque and not erased', () => {
      context.fillStyle = 'rgb(1,2,3)';
      context.save();
      context.fillStyle = 'rgb(9,9,9)';
      context.globalAlpha = 0.5;
      context.globalCompositeOperation = 'destination-out';
      context.restore();
      fillSquare();

      expect(context.markup()).toContain('fill="rgb(1,2,3)"/>');
    });

    it('WHEN they are restored THEN a text has the old font and alignment', () => {
      context.textAlign = 'center';
      context.textBaseline = 'top';
      context.font = '12px serif';
      context.save();
      context.textAlign = 'right';
      context.textBaseline = 'bottom';
      context.font = '20px monospace';
      context.restore();
      context.fillText('a', 0, 0);

      const markup = context.markup();

      expect(markup).toContain('style="font:12px serif"');
      expect(markup).toContain('text-anchor="middle"');
      expect(markup).toContain('<text x="0" y="10" ');
    });
  });

  describe('GIVEN a path that starts at the origin', () => {
    beforeEach(() => {
      context.moveTo(0, 0);
    });

    it('WHEN a quadratic curve is stroked THEN the path data holds its control point and its end', () => {
      context.quadraticCurveTo(5, 0, 5, 5);
      context.stroke();

      expect(context.markup()).toContain('d="M0 0Q5 0 5 5"');
    });

    it('WHEN a cubic curve is stroked THEN the path data holds both control points and its end', () => {
      context.bezierCurveTo(1, 2, 3, 4, 5, 6);
      context.stroke();

      expect(context.markup()).toContain('d="M0 0C1 2 3 4 5 6"');
    });
  });
});
