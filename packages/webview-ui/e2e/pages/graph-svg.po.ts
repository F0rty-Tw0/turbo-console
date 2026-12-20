import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { NEXT_FRAME } from '../common/graph.const.ts';
import type { PressPngs } from '../common/graph.type.ts';
import { pngInfoOf } from '../test/utils/graph-png.spec.util.ts';
import { maxChannelDeltaOf } from '../test/utils/graph-press-delta.spec.util.ts';
import { drawsWithoutLayers, forcesRender } from '../test/utils/graph-quiet-canvas.spec.util.ts';
import {
  differingShareOf,
  drawingSizeOf,
  embeddedFontsOf,
  exportedPairOf,
  exportedSvgOf,
  firstIconClipOf
} from '../test/utils/graph-svg.spec.util.ts';
import { GraphPointer } from './graph-pointer.po.ts';
import { GraphPage } from './graph.po.ts';

/** A pixel counts as different when some channel is more than this many levels off: text is anti-aliased otherwise in a canvas than in an SVG. */
const CHANNEL_TOLERANCE = 32;

/** The largest share of different pixels an SVG may have next to the PNG of the same graph. */
const MOST_DIFFERENT = 0.02;

/** A drawn label that is one package name of the large graph. */
const PACKAGE_NAME = /^pkg-\d{3}$/u;

/** A drawn label that is a number alone: a module link's import count. */
const IMPORT_COUNT = /^\d+$/u;

const FONT_FACE = /<style>@font-face.*?<\/style>/u;

const attachPng = async (name: string, png: string): Promise<void> => {
  const path = test.info().outputPath(name);

  await writeFile(path, png, 'base64');
  await test.info().attach(name, { path, contentType: 'image/png' });
};

/** Exports the drawn graph as SVG through the probe, or takes an SVG the page posted, and opens the saved file in a page of its own, as a browser opens a download. */
export class GraphSvgPage {
  private readonly graph: GraphPage;
  private readonly page: Page;
  private readonly pointer: GraphPointer;
  private canvasDelta: number | null;
  private differingShare: number | null;
  private file: Page | null;
  private svg: string;

  public constructor(page: Page) {
    this.page = page;
    this.graph = new GraphPage(page);
    this.pointer = new GraphPointer(page);
    this.canvasDelta = null;
    this.differingShare = null;
    this.file = null;
    this.svg = '';
  }

  /** Exports the graph both ways, draws the SVG file at pixel ratio 1 and compares the two; both pictures and the share are attached as `name`. */
  public async compareWithPng(name: string): Promise<void> {
    const { svg, png } = await this.page.evaluate(exportedPairOf);
    const { width, height } = pngInfoOf(png);
    const file = await this.openFile(`${name}.svg`, svg);

    await file.setViewportSize({ width, height });
    await file.evaluate(embeddedFontsOf);

    const picture = await file.screenshot();
    const drawn = picture.toString('base64');
    const share = await this.page.evaluate(differingShareOf, { drawn, expected: png, tolerance: CHANNEL_TOLERANCE });

    this.differingShare = share;
    test.info().annotations.push({ type: 'share', description: `${name} ${share.toFixed(4)}, svg ${svg.length} chars` });
    await attachPng(`${name}-svg.png`, drawn);
    await attachPng(`${name}-png.png`, png);
  }

  /** Shoots the quiet canvas, exports the SVG, forces a redraw and shoots it again, keeping the largest channel change. */
  public async exportBetweenShots(): Promise<void> {
    await this.page.evaluate(drawsWithoutLayers);

    const before = await this.canvasShot();

    await this.page.evaluate(exportedSvgOf);
    await this.page.evaluate(forcesRender);

    const during = await this.canvasShot();
    const pngs: PressPngs = { before, during };

    this.canvasDelta = await this.page.evaluate(maxChannelDeltaOf, pngs);
  }

  /** Exports the SVG and opens the saved file. */
  public async openExport(): Promise<void> {
    const svg = await this.page.evaluate(exportedSvgOf);

    this.svg = svg;
    this.file = await this.openFile('graph.svg', svg);
  }

  /** Saves `svg` as `name`.svg and opens the file; its whole picture is attached. */
  public async openSaved(name: string, svg: string): Promise<void> {
    const file = await this.openFile(`${name}.svg`, svg);
    const size = await file.evaluate(drawingSizeOf);

    await file.setViewportSize(size);

    const picture = await file.screenshot();

    await attachPng(`${name}.png`, picture.toString('base64'));
    this.file = file;
  }

  /** Saves `svg` as `name`.svg and opens the file; a close-up, its top left corner at full size, is attached. */
  public async openCloseUp(name: string, svg: string): Promise<void> {
    const file = await this.openFile(`${name}.svg`, svg);
    const picture = await file.screenshot();

    await attachPng(`${name}.png`, picture.toString('base64'));
    this.file = file;
  }

  /** The opened file is well-formed: a browser puts a `parsererror` element in one that is not. */
  public async expectWellFormed(): Promise<void> {
    await expect(this.openedFile().locator('parsererror')).toHaveCount(0);
  }

  /** The opened file draws exactly `count` package names of the large graph. */
  public async expectPackageNames(count: number): Promise<void> {
    await this.expectTexts(PACKAGE_NAME, count);
  }

  /** The opened file draws exactly `count` texts that match `label`. */
  public async expectTexts(label: RegExp, count: number): Promise<void> {
    await expect(this.openedFile().locator('text', { hasText: label })).toHaveCount(count);
  }

  /** The longest side of the opened file's drawing is at most `ratio` times its shortest. */
  public async expectSidesWithin(ratio: number): Promise<void> {
    const { width, height } = await this.openedFile().evaluate(drawingSizeOf);

    expect(Math.max(width, height) / Math.min(width, height)).toBeLessThanOrEqual(ratio);
  }

  /** The import counts the opened file draws are exactly `counts`, sorted. */
  public async expectImportCounts(counts: string[]): Promise<void> {
    const texts = await this.openedFile().locator('text', { hasText: IMPORT_COUNT }).allTextContents();

    expect(texts.sort()).toEqual(counts);
  }

  /** The last `compareWithPng` found at most 2% of the pixels different; throws when none ran. */
  public expectSameDrawing(): void {
    const { differingShare } = this;

    if (differingShare === null) throw new Error('graph e2e: no SVG was compared');

    expect(differingShare).toBeLessThanOrEqual(MOST_DIFFERENT);
  }

  /** The last `exportBetweenShots` changed no channel of any pixel; throws when none ran. */
  public expectCanvasUntouched(): void {
    const { canvasDelta } = this;

    if (canvasDelta === null) throw new Error('graph e2e: no export ran between two shots');

    expect(canvasDelta).toBe(0);
  }

  /** The opened file loaded the codicon font it carries. */
  public async expectIconFontLoaded(): Promise<void> {
    const fonts = await this.openedFile().evaluate(embeddedFontsOf);

    expect(fonts).toEqual(['codicon loaded']);
  }

  /** The first icon of the opened file looks different in the same file without its font, so it is the carried font that draws it. */
  public async expectIconDrawnByFont(): Promise<void> {
    const withFont = this.openedFile();
    const bare = await this.openFile('graph-without-font.svg', this.svg.replace(FONT_FACE, ''));
    const clip = await withFont.evaluate(firstIconClipOf);
    const icon = await withFont.screenshot({ clip });
    const fallback = await bare.screenshot({ clip });
    const pair = { drawn: icon.toString('base64'), expected: fallback.toString('base64'), tolerance: CHANNEL_TOLERANCE };
    const share = await this.page.evaluate(differingShareOf, pair);

    await attachPng('icon-with-font.png', pair.drawn);
    await attachPng('icon-without-font.png', pair.expected);
    expect(share).toBeGreaterThan(MOST_DIFFERENT);
  }

  private async canvasShot(): Promise<string> {
    await this.pointer.waitForQuietCanvas();
    await this.page.evaluate(NEXT_FRAME);

    const shot = await this.graph.container.screenshot();

    return shot.toString('base64');
  }

  private openedFile(): Page {
    if (this.file === null) throw new Error('graph e2e: no SVG file is open');

    return this.file;
  }

  private async openFile(name: string, svg: string): Promise<Page> {
    const path = test.info().outputPath(name);
    const url = pathToFileURL(path);
    const file = await this.page.context().newPage();

    await writeFile(path, svg);
    await file.goto(url.href);

    return file;
  }
}
