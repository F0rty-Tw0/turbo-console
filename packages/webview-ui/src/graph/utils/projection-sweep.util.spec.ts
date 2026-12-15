import { describe, expect, it } from 'vitest';

import { pullBack, sweep } from './projection-sweep.util.ts';
import { ONE_GAP_CONSTRAINTS_STUB } from '../test/stubs/leaf-constraints.stub.ts';

describe('FEATURE: projection sweeps', () => {
  describe('GIVEN two leaves at x 0 and one constraint keeping them 10 px apart', () => {
    it('WHEN one sweep runs THEN each leaf moves half the shortfall apart', () => {
      const xs = Float64Array.from([0, 0]);

      sweep(ONE_GAP_CONSTRAINTS_STUB, xs);

      expect([...xs]).toStrictEqual([-5, 5]);
    });

    it('WHEN one sweep runs THEN it returns the 10 px shortfall it met', () => {
      const xs = Float64Array.from([0, 0]);

      const worst = sweep(ONE_GAP_CONSTRAINTS_STUB, xs);

      expect(worst).toBe(10);
    });
  });

  describe('GIVEN two leaves already 10 px apart', () => {
    it('WHEN one sweep runs THEN it returns 0 and moves neither', () => {
      const xs = Float64Array.from([-5, 5]);

      const worst = sweep(ONE_GAP_CONSTRAINTS_STUB, xs);

      expect([worst, ...xs]).toStrictEqual([0, -5, 5]);
    });
  });

  describe('GIVEN two leaves 5 px either side of their origin at 0', () => {
    it('WHEN they are pulled back THEN each moves 2% of its way home', () => {
      const xs = Float64Array.from([-5, 5]);
      const origin = Float64Array.from([0, 0]);

      pullBack(xs, origin);

      expect([...xs]).toStrictEqual([-4.9, 4.9]);
    });
  });
});
