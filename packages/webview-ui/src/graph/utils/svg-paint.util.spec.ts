import { describe, expect, it } from 'vitest';

import { IDENTITY_MATRIX, composed } from './svg-geometry.util.ts';
import { colourMarkupOf, gradientMarkupOf, linearGradientOf } from './svg-paint.util.ts';

describe('FEATURE: svg-paint', () => {
  describe('GIVEN a translucent colour', () => {
    it('WHEN it fills at alpha 0.5 THEN both alphas are multiplied', () => {
      expect(colourMarkupOf('fill', 'rgba(10,20,30,0.5)', 0.5)).toBe('fill="rgb(10,20,30)" fill-opacity="0.25"');
    });
  });

  describe('GIVEN a colour that is no hex or rgb text', () => {
    it('WHEN it strokes THEN it is written as it is, with the characters XML reserves escaped', () => {
      expect(colourMarkupOf('stroke', 'a"b', 1)).toBe('stroke="a&#34;b"');
    });
  });

  describe('GIVEN a linear gradient with two stops', () => {
    it('WHEN it is written under a move THEN its line is moved and each stop has its colour and opacity', () => {
      const gradient = linearGradientOf(0, 0, 0, 60);
      const moved = composed(IDENTITY_MATRIX, [1, 0, 0, 1, 10, 20]);

      gradient.addColorStop(0.0375, 'rgba(255,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,255,0.5)');

      const markup = gradientMarkupOf('glow', gradient, moved);

      expect(markup).toContain('<linearGradient id="glow" gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="10" y2="80">');
      expect(markup).toContain('<stop offset="0.0375" stop-color="rgb(255,0,0)"/>');
      expect(markup).toContain('<stop offset="1" stop-color="rgb(0,0,255)" stop-opacity="0.5"/>');
    });
  });
});
