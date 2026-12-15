import { describe, expect, it } from 'vitest';

import { valueAt } from './typed-array.util.ts';

describe('FEATURE: a number read from a typed array', () => {
  describe('GIVEN the array [3, 5]', () => {
    const values = Float64Array.from([3, 5]);

    it('WHEN index 1 is read THEN it gives 5', () => {
      const value = valueAt(values, 1);

      expect(value).toBe(5);
    });

    it('WHEN index 2, past the end, is read THEN it gives 0', () => {
      const value = valueAt(values, 2);

      expect(value).toBe(0);
    });
  });
});
