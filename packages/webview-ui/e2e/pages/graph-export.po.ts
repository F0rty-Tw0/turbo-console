import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import type { GraphExportSvgMessage } from '../../src/bridge/common/graph-message.type.ts';
import { EXPORT_LABEL } from '../../src/graph/common/graph.const.ts';
import { BREAK_CANVAS_READS, DEFAULT_POLL_MS, NEXT_FRAME } from '../common/graph.const.ts';
import type { ExportImageMessage, PngBounds, PngInfo, TitleBandInk } from '../common/graph.type.ts';
import { pngInfoOf, titleBandInkOf } from '../test/utils/graph-png.spec.util.ts';
import { exportImagePosted, exportSvgPosted, readPosted } from '../test/utils/graph-posted.spec.util.ts';

/** The message's image is a PNG and each side lies in `bounds`, ends included. */
const expectPngIn = (message: ExportImageMessage, bounds: PngBounds): void => {
  const info: PngInfo = pngInfoOf(message.png);

  expect(info.isPng).toBe(true);
  expect(info.width).toBeGreaterThanOrEqual(bounds.minWidth);
  expect(info.width).toBeLessThanOrEqual(bounds.maxWidth);
  expect(info.height).toBeGreaterThanOrEqual(bounds.minHeight);
  expect(info.height).toBeLessThanOrEqual(bounds.maxHeight);
};

/** The Export image button and the `exportImage` and `exportSvg` messages it posts to the host stub, the PNGs read as headers and title pixels. */
export class GraphExport {
  public readonly button: Locator;

  private readonly page: Page;

  public constructor(page: Page) {
    this.page = page;
    this.button = page.getByRole('button', { name: EXPORT_LABEL, exact: true });
  }

  public async press(): Promise<void> {
    await this.button.click();
  }

  /** Every canvas read throws from now on, so the next export fails. */
  public async breakCanvasReads(): Promise<void> {
    await this.page.evaluate(BREAK_CANVAS_READS);
  }

  /** Clicks the button's spot even while it is disabled; a disabled button swallows the click. */
  public async pressDisabled(): Promise<void> {
    await this.button.click({ force: true });
  }

  /** Exactly one image was posted, an `exportImage`; it is a PNG and each side lies in `bounds`, ends included. */
  public async expectOnePng(bounds: PngBounds): Promise<void> {
    await expect.poll(async (): Promise<number> => this.postedCount()).toBe(1);

    const messages = await this.pngMessages();

    expect(messages).toHaveLength(1);

    for (const message of messages) expectPngIn(message, bounds);
  }

  /** Exactly one image was posted, an `exportSvg`; returns its SVG text. */
  public async expectOneSvg(timeout = DEFAULT_POLL_MS): Promise<string> {
    await expect.poll(async (): Promise<number> => this.postedCount(), { timeout }).toBe(1);

    const svgs = await this.svgMessages();

    expect(svgs).toHaveLength(1);

    return svgs[0]?.svg ?? '';
  }

  /** Exactly one image was posted, an `exportImage`, and the title of the box at its top is drawn in that box's top padding band. */
  public async expectTopTitleDrawn(): Promise<void> {
    const ink = await this.titleInk();

    expect(ink.inside).toBeGreaterThan(0);
  }

  /** As `expectTopTitleDrawn`, and none of that title reaches the 32 px next to either side of the image. */
  public async expectTopTitleClearOfSides(): Promise<void> {
    const ink = await this.titleInk();

    expect(ink.inside).toBeGreaterThan(0);
    expect(ink.nearSides).toBe(0);
  }

  /** Two frames on, still neither an `exportImage` nor an `exportSvg` was posted. */
  public async expectNonePosted(): Promise<void> {
    await this.page.evaluate(NEXT_FRAME);

    const count = await this.postedCount();

    expect(count).toBe(0);
  }

  private async titleInk(): Promise<TitleBandInk> {
    await expect.poll(async (): Promise<number> => this.postedCount()).toBe(1);

    const [message] = await this.pngMessages();

    return this.page.evaluate(titleBandInkOf, message?.png ?? '');
  }

  private async postedCount(): Promise<number> {
    const pngs = await this.pngMessages();
    const svgs = await this.svgMessages();

    return pngs.length + svgs.length;
  }

  private async pngMessages(): Promise<ExportImageMessage[]> {
    const posted = await readPosted(this.page);

    return exportImagePosted(posted);
  }

  private async svgMessages(): Promise<GraphExportSvgMessage[]> {
    const posted = await readPosted(this.page);

    return exportSvgPosted(posted);
  }
}
