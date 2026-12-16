import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { nextPaint } from './next-paint.ts';

const settledTasks = async (): Promise<void> => {
  const wait = (resolve: () => void): void => {
    setTimeout(resolve, 0);
  };

  return new Promise(wait);
};

describe('FEATURE: nextPaint', () => {
  let callbacks: FrameRequestCallback[];
  let onPainted: () => void;

  const runFrame = async (): Promise<void> => {
    const due = callbacks.splice(0);

    due.forEach((callback) => callback(0));
    await settledTasks();
  };

  beforeEach(() => {
    callbacks = [];
    onPainted = vi.fn<() => void>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback): number => callbacks.push(callback));
    void nextPaint().then(onPainted);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN a paint waited for', () => {
    it('WHEN the first frame runs THEN it still waits, as that frame is not painted yet', async () => {
      await runFrame();

      expect(onPainted).not.toHaveBeenCalled();
    });

    it('WHEN the second frame runs THEN it resolves', async () => {
      await runFrame();
      await runFrame();

      expect(onPainted).toHaveBeenCalledOnce();
    });
  });
});
