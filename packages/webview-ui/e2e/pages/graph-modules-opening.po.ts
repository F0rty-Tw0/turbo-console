import type { JSHandle, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import { MODULES_BAR } from '../common/graph-modules.const.ts';

const STATUS = `${MODULES_BAR} .modules-bar-status`;

/** In the page: collects the start time of every animation frame in which the status line reads "Opening …". */
const openingFramesOf = (selector: string): number[] => {
  const frames: number[] = [];
  const status = document.querySelector(selector);
  const onFrame = (startedAt: number): void => {
    const text = status?.textContent ?? '';
    const isOpening = text.startsWith('Opening ');

    if (isOpening) frames.push(startedAt);

    requestAnimationFrame(onFrame);
  };

  requestAnimationFrame(onFrame);

  return frames;
};

/** Tells whether Expand all's opening notice was painted, also when the page is blocked right after it. */
export class GraphModulesOpening {
  private readonly page: Page;
  private frames: JSHandle<number[]> | null = null;

  public constructor(page: Page) {
    this.page = page;
  }

  /** Starts collecting the frames with the notice; call it before Expand all is pressed. */
  public async watch(): Promise<void> {
    this.frames = await this.page.evaluateHandle(openingFramesOf, STATUS);
  }

  /** A frame starts before its own paint, so two frames with the notice mean that the first of them was painted. */
  public async expectPainted(): Promise<void> {
    const { frames } = this;

    if (frames === null) throw new Error('graph e2e: watch() was not called before Expand all');

    const startTimes = await frames.jsonValue();

    expect(startTimes.length).toBeGreaterThanOrEqual(2);
  }
}
