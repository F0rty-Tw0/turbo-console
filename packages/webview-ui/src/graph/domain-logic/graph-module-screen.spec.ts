import type { Mock, Mocked } from 'vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModuleCounts, ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import { MODULE_SLOW_TEXT } from '../common/graph-module.const.ts';
import type { ModuleScreen, ModuleScreenDeps, ModuleScreenLayout } from '../common/module-mode.type.ts';
import type { ModuleFileLeaf, ModuleLeaf, ModuleScene, ModuleShown } from '../common/module-scene.type.ts';
import type { PageElements } from '../common/page-elements.type.ts';
import { fakeDocumentMock } from '../test/mocks/fake-document.mock.ts';
import { pageMock } from '../test/mocks/page.mock.ts';
import { MODULES_FOUND_STUB } from '../test/stubs/module-scene.stub.ts';
import { settled } from '../test/utils/graph-package-side.spec.util.ts';
import { freshModulesViewOf } from '../utils/fresh-view-state.util.ts';
import { moduleStatusOf, moduleTooltipOf } from '../utils/module-banner.util.ts';
import { moduleLoopsOf } from '../utils/module-loops.util.ts';
import { moduleScreenOf } from './graph-module-screen.ts';

/** Ends a frame wait or a draw the test holds back. */
type PendingStep = () => void;

const COUNTS: ModuleCounts = { unresolved: 4, external: 3, assets: 2, self: 1 };

const FOUND: ModulesFound = { ...MODULES_FOUND_STUB, counts: COUNTS };

const foundWith = (count: number): ModulesFound => {
  const files = Array.from({ length: count }, (_, index) => `f${index}.ts`);
  const found: ModulesFound = { ...FOUND, files };

  return found;
};

const FOUND_300 = foundWith(300);

const FOUND_10K = foundWith(10_000);

const OPENING_TEXT = 'Opening 10,000 files…';

const COUNTS_TEXT = moduleStatusOf(FOUND_10K);

const FRESH_WEB: ModulesViewState = freshModulesViewOf('web');

const TYPES_OFF: ModuleShown = { types: false, tests: true, lazies: true };

const WEB_TYPES_OFF: ModulesViewState = { ...FRESH_WEB, shown: TYPES_OFF };

const fileLeafOf = (_: unknown, index: number): ModuleLeaf => {
  const leaf: ModuleFileLeaf = { kind: 'file', id: `file:f${index}.ts`, path: `f${index}.ts`, label: `f${index}.ts`, parent: 'dir:' };

  return leaf;
};

const LEAVES_301: ModuleLeaf[] = Array.from({ length: 301 }, fileLeafOf);

const FILE_IDS_301 = LEAVES_301.map((leaf) => leaf.id);

const SCENE_OF_301: ModuleScene = {
  boxes: [],
  leaves: LEAVES_301,
  links: [],
  leafCount: 301,
  fileIds: FILE_IDS_301,
  circular: new Set()
};

describe('FEATURE: moduleScreenOf', () => {
  let page: PageElements;
  let layout: Mocked<ModuleScreenLayout>;
  let screen: ModuleScreen;
  let onDrawn: Mock<(scene: ModuleScene) => void>;
  let nextPaint: Mock<ModuleScreenDeps['nextPaint']>;

  beforeEach(() => {
    vi.stubGlobal('document', fakeDocumentMock());
    page = pageMock();
    layout = { draw: vi.fn(async (): Promise<void> => Promise.resolve()), scene: vi.fn(() => SCENE_OF_301), clear: vi.fn() };
    onDrawn = vi.fn<(scene: ModuleScene) => void>();
    nextPaint = vi.fn(async (): Promise<void> => Promise.resolve());
    screen = moduleScreenOf({ page, layout, showGraph: vi.fn(), onDrawn, nextPaint, loopsOf: moduleLoopsOf });
    screen.enter();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN the screen entered on web', () => {
    it('WHEN it is scanning THEN the bar reads Modules of web and Scanning web…, with Refresh shown and no banner', () => {
      screen.scanning('web');

      expect([
        page.modules.title.textContent,
        page.modules.status.textContent,
        page.modules.refresh.hidden,
        page.modules.banner.hidden
      ]).toStrictEqual(['Modules of web', 'Scanning web…', false, true]);
    });

    it('WHEN it fails THEN the banner reads Could not scan web. with Retry shown', () => {
      screen.failed('web');

      expect([page.modules.bannerText.textContent, page.modules.banner.hidden, page.modules.retry.hidden]).toStrictEqual([
        'Could not scan web.',
        false,
        false
      ]);
    });

    it('WHEN web is shown with Type-only imports off THEN the status and tooltip follow and Retry stays hidden', async () => {
      screen.shown('web', FOUND, WEB_TYPES_OFF, { kind: 'first' });
      await vi.waitFor(() => expect(layout.draw).toHaveBeenCalledOnce());

      expect([page.modules.status.textContent, page.modules.status.title, page.modules.retry.hidden]).toStrictEqual([
        '6 files · 9 imports · 4 unresolved',
        '3 external · 2 assets · 1 self',
        true
      ]);
    });

    it('WHEN 301 leaves are drawn THEN the slow notice shows MODULE_SLOW_TEXT', async () => {
      screen.shown('web', FOUND, FRESH_WEB, { kind: 'first' });
      await vi.waitFor(() => expect(page.modules.slow.hidden).toBe(false));

      expect(page.modules.slow.textContent).toBe(MODULE_SLOW_TEXT);
    });

    it('WHEN a draw lands THEN onDrawn gets layout.scene()', async () => {
      screen.shown('web', FOUND, FRESH_WEB, { kind: 'first' });
      await vi.waitFor(() => expect(onDrawn).toHaveBeenCalledOnce());

      expect(onDrawn.mock.calls).toStrictEqual([[SCENE_OF_301]]);
    });
  });

  describe('GIVEN web scanning with no graph drawn', () => {
    beforeEach(() => {
      layout.scene.mockReturnValue(null);
      screen.scanning('web');
    });

    it('WHEN it fails THEN the bar no longer reads Scanning web…', () => {
      screen.failed('web');

      expect([page.modules.status.textContent, page.modules.status.title]).toStrictEqual(['', '']);
    });

    it('WHEN it fails THEN the layout is cleared once more, so a first draw still in flight lands on nothing', () => {
      screen.failed('web');

      expect(layout.clear).toHaveBeenCalledTimes(2);
    });

    it('WHEN it is read THEN nothing is drawn', () => {
      expect(screen.isDrawn()).toBe(false);
    });

    it('WHEN a draw lands on nothing THEN onDrawn is not called', async () => {
      screen.drawAgain(FOUND, FRESH_WEB, { kind: 'keep' });
      await settled();

      expect(onDrawn).not.toHaveBeenCalled();
    });
  });

  describe('GIVEN web failed on Refresh with its graph still drawn', () => {
    beforeEach(() => {
      screen.failed('web');
    });

    it('WHEN it is read THEN a graph is drawn', () => {
      expect(screen.isDrawn()).toBe(true);
    });

    it('WHEN it is drawn again THEN the view is laid out and the banner still reads Could not scan web. with Retry', () => {
      screen.drawAgain(FOUND, WEB_TYPES_OFF, { kind: 'keep' });

      expect([layout.draw.mock.calls, page.modules.bannerText.textContent, page.modules.retry.hidden]).toStrictEqual([
        [[FOUND, WEB_TYPES_OFF, { kind: 'keep' }]],
        'Could not scan web.',
        false
      ]);
    });
  });

  describe('GIVEN web shown with 301 leaves, then failed on Refresh', () => {
    it('WHEN it is scanning again THEN the banner, Retry and slow notice hide and the canvas is cleared', async () => {
      screen.shown('web', FOUND, FRESH_WEB, { kind: 'first' });
      await vi.waitFor(() => expect(page.modules.slow.hidden).toBe(false));
      screen.failed('web');
      screen.scanning('web');

      expect([
        page.modules.banner.hidden,
        page.modules.retry.hidden,
        page.modules.slow.hidden,
        layout.clear.mock.calls.length
      ]).toStrictEqual([true, true, true, 1]);
    });
  });

  describe('GIVEN Expand all pressed on web with 300 files', () => {
    it('WHEN nothing else happens THEN the counts stay and it is drawn at once, waiting for no frame', () => {
      screen.shown('web', FOUND_300, FRESH_WEB, { kind: 'expand' });

      expect([page.modules.status.textContent, layout.draw.mock.calls.length, nextPaint.mock.calls.length]).toStrictEqual([
        moduleStatusOf(FOUND_300),
        1,
        0
      ]);
    });
  });

  describe('GIVEN Expand all pressed on web with 10,000 files', () => {
    let frames: PendingStep[];
    let draws: PendingStep[];

    const paintFrame = async (index: number): Promise<void> => {
      frames.at(index)?.();
      await settled();
    };
    const endDraw = async (index: number): Promise<void> => {
      draws.at(index)?.();
      await settled();
    };
    const pendingIn = async (list: PendingStep[]): Promise<void> => {
      const keep = (resolve: PendingStep): void => {
        list.push(resolve);
      };

      return new Promise(keep);
    };
    const expandAll = (): void => screen.shown('web', FOUND_10K, FRESH_WEB, { kind: 'expand' });
    const statusText = (): string | null => page.modules.status.textContent;

    beforeEach(() => {
      frames = [];
      draws = [];
      nextPaint.mockImplementation(async () => pendingIn(frames));
      layout.draw.mockImplementation(async () => pendingIn(draws));
      expandAll();
    });

    it('WHEN nothing else happens THEN the bar reads Opening 10,000 files… with no tooltip and nothing is drawn', () => {
      expect([statusText(), page.modules.status.title, layout.draw.mock.calls.length]).toStrictEqual([OPENING_TEXT, '', 0]);
    });

    it('WHEN the frame is painted THEN it is drawn once, the notice still showing', async () => {
      await paintFrame(0);

      expect([statusText(), layout.draw.mock.calls]).toStrictEqual([OPENING_TEXT, [[FOUND_10K, FRESH_WEB, { kind: 'expand' }]]]);
    });

    it('WHEN the draw ends THEN the counts and their tooltip are back', async () => {
      await paintFrame(0);
      await endDraw(0);

      expect([statusText(), page.modules.status.title]).toStrictEqual([COUNTS_TEXT, moduleTooltipOf(FOUND_10K)]);
    });

    it('WHEN the draw ends and it is pressed again THEN the notice is back and it is drawn again', async () => {
      await paintFrame(0);
      await endDraw(0);
      expandAll();

      const text = statusText();

      await paintFrame(1);

      expect([text, layout.draw.mock.calls.length]).toStrictEqual([OPENING_TEXT, 2]);
    });

    it('WHEN the draw fails THEN the counts are back and the slow notice is hidden', async () => {
      layout.scene.mockReturnValue(null);
      await paintFrame(0);
      await endDraw(0);

      expect([statusText(), page.modules.slow.hidden]).toStrictEqual([COUNTS_TEXT, true]);
    });

    it('WHEN web is shown again before the frame THEN the counts are back and only that draw starts', async () => {
      screen.shown('web', FOUND_10K, FRESH_WEB, { kind: 'keep' });

      const text = statusText();

      await paintFrame(0);

      expect([text, layout.draw.mock.calls]).toStrictEqual([COUNTS_TEXT, [[FOUND_10K, FRESH_WEB, { kind: 'keep' }]]]);
    });

    it('WHEN another found is shown while the draw runs THEN its counts stay once the older draw ends', async () => {
      await paintFrame(0);
      screen.shown('web', FOUND, FRESH_WEB, { kind: 'keep' });

      const text = statusText();

      await endDraw(0);

      expect([text, statusText()]).toStrictEqual([moduleStatusOf(FOUND), moduleStatusOf(FOUND)]);
    });

    it('WHEN web is shown again and Expand all pressed again before the frame THEN the first press never draws and the second one does', async () => {
      screen.shown('web', FOUND_10K, FRESH_WEB, { kind: 'keep' });
      expandAll();
      await paintFrame(0);

      const early = layout.draw.mock.calls.length;

      await paintFrame(1);

      expect([early, layout.draw.mock.calls.length, statusText()]).toStrictEqual([1, 2, OPENING_TEXT]);
    });

    it('WHEN a Refresh fails while it draws THEN the counts are back at its end and the failed banner stays', async () => {
      await paintFrame(0);
      screen.failed('web');

      const text = statusText();

      await endDraw(0);

      expect([text, statusText(), page.modules.bannerText.textContent, page.modules.retry.hidden]).toStrictEqual([
        OPENING_TEXT,
        COUNTS_TEXT,
        'Could not scan web.',
        false
      ]);
    });

    it('WHEN a folder is toggled after a failed Refresh THEN the counts are back at once and the failed banner stays', () => {
      screen.failed('web');
      screen.drawAgain(FOUND_10K, FRESH_WEB, { kind: 'anchor', id: 'dir:src' });

      expect([statusText(), page.modules.status.title, page.modules.bannerText.textContent, page.modules.retry.hidden]).toStrictEqual([
        COUNTS_TEXT,
        moduleTooltipOf(FOUND_10K),
        'Could not scan web.',
        false
      ]);
    });

    it('WHEN a Refresh fails before the frame with no graph drawn THEN the status is empty and no draw starts', async () => {
      layout.scene.mockReturnValue(null);
      screen.failed('web');
      await paintFrame(0);

      expect([statusText(), layout.draw.mock.calls.length]).toStrictEqual(['', 0]);
    });

    it('WHEN api is scanned before the frame THEN the bar reads Scanning api… and no draw starts', async () => {
      screen.scanning('api');
      await paintFrame(0);

      expect([statusText(), layout.draw.mock.calls.length]).toStrictEqual(['Scanning api…', 0]);
    });

    it('WHEN the page leaves before the frame THEN no draw starts', async () => {
      screen.exit();
      await paintFrame(0);

      expect(layout.draw).not.toHaveBeenCalled();
    });

    it('WHEN it is pressed again before the frame and while it draws THEN it is drawn once', async () => {
      expandAll();
      await paintFrame(0);
      expandAll();
      await paintFrame(1);

      expect([statusText(), layout.draw.mock.calls.length]).toStrictEqual([OPENING_TEXT, 1]);
    });
  });
});
