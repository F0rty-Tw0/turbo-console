import type { Locator, Page } from '@playwright/test';
import { mergeTests } from '@playwright/test';

import { ALL_OPEN_IDS, D9_IDS, EXPAND_ALL_LABEL, LAZIES_LABEL, RESET_VIEW_LABEL } from './common/graph-modules.const.ts';
import { test as modulesTest } from './graph-modules.fixture.ts';
import { test as svgTest } from './graph-svg.fixture.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { THEME_DARK_STUB } from './test/stubs/graph-theme.stub.ts';
import { loneFilesOf, modulesAtCapOf } from './test/utils/graph-modules.spec.util.ts';
import { OVERSIZE_NOTICE_TEXT, TIMEOUT_NOTICE_TEXT } from '../src/graph/common/graph.const.ts';

const test = mergeTests(modulesTest, svgTest);

const D6 = { description: '2026-12-16-graph-svg-export D6', type: 'requirement' };

const D4 = { description: '2026-12-16-module-scan-limit D4', type: 'requirement' };

/** The root box, the 250 folders and the 50 stubs of `modulesAtCapOf`. */
const CLOSED_COUNT = 301;

/** The same with the 5000 files in their opened folders. */
const OPEN_COUNT = 5301;

/** The root box and the 50 root folders of `loneFilesOf`. */
const LONE_CLOSED_COUNT = 51;

/** The same with its 5000 folders and 5000 files. */
const LONE_OPEN_COUNT = 10_051;

const OPENING_STATUS = /^Opening 5,000 files…$/u;

const COUNTS_STATUS = /^5000 files · /u;

const FILE_NAME = /^f\d\d\.ts$/u;

const FOLDER_NAME = /^m\d{3}$/u;

/** The production 5 s layout limit and the draw after it, 8 s in all on an idle PC; the rest is room for a loaded one. */
const NOTICE_WAIT_MS = 20_000;

const attachShot = async (target: Locator | Page, name: string): Promise<void> => {
  const path = test.info().outputPath(name);

  await target.screenshot({ path });
  await test.info().attach(name, { path, contentType: 'image/png' });
};

test.describe('FEATURE: package modules Expand all', () => {
  test(
    'GIVEN the D9 view, Expand all opens every folder and fits, and Reset view folds them back',
    { annotation: D6 },
    async ({ graphCanvas, graphLook, graphModulePanels, graphModules, shownModules }): Promise<void> => {
      await test.step('WHEN app is shown at D9 and zoomed in', async (): Promise<void> => {
        await shownModules();
        await graphLook.applyTheme(THEME_DARK_STUB);
        await graphCanvas.zoomBy(-500);
        await graphCanvas.expectNodeOutOfView();
      });

      await test.step('AND Expand all is pressed', async (): Promise<void> => graphModules.pressExpandAll());

      await test.step('THEN every folder is open, the test file still hidden', async (): Promise<void> =>
        graphModules.expectIds(ALL_OPEN_IDS));

      await test.step('AND every node is in view', async (): Promise<void> => graphCanvas.expectAllNodesInView());

      await test.step('AND a picture of the Controls panel is attached', async (): Promise<void> =>
        attachShot(graphModulePanels.controls, 'controls-panel.png'));

      await test.step('WHEN Reset view is pressed', async (): Promise<void> => graphModules.pressReset());

      await test.step('THEN the D9 view is back', async (): Promise<void> => graphModules.expectIds(D9_IDS));
    }
  );

  test(
    'GIVEN focus on the last View box, Tab reaches Expand all and then Reset view',
    { annotation: D6 },
    async ({ graphKeys, graphModules, graphPage, shownModules }): Promise<void> => {
      await test.step('WHEN app is shown and Dynamic/require has focus', async (): Promise<void> => {
        await shownModules();
        await graphModules.focusCheck(LAZIES_LABEL);
      });

      await test.step('AND Tab is pressed', async (): Promise<void> => graphPage.pressKey('Tab'));

      await test.step('THEN Expand all has focus', async (): Promise<void> => graphKeys.expectFocusedName(EXPAND_ALL_LABEL));

      await test.step('WHEN Tab is pressed again', async (): Promise<void> => graphPage.pressKey('Tab'));

      await test.step('THEN Reset view has focus', async (): Promise<void> => graphKeys.expectFocusedName(RESET_VIEW_LABEL));
    }
  );

  test(
    'GIVEN 5000 files whose layout blocks the page, Expand all shows the opening notice before the block',
    { annotation: D4 },
    async ({ graphHost, graphModules, graphModulesHost, graphModulesOpening, graphPage, graphProbe }): Promise<void> => {
      test.slow();

      await test.step('WHEN the package is shown with its folders closed', async (): Promise<void> => {
        await graphPage.open();
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphModulesHost.sendShowModules('app');
        await graphModulesHost.answerModules(loneFilesOf());
        await graphProbe.expectNodeCount(LONE_CLOSED_COUNT);
      });

      await test.step('AND the frames with the notice are counted', async (): Promise<void> => graphModulesOpening.watch());

      await test.step('AND Expand all is pressed', async (): Promise<void> => graphModules.pressExpandAll());

      await test.step('THEN the notice says the graph is too large for the full layout', async (): Promise<void> =>
        graphPage.expectFallbackNotice(OVERSIZE_NOTICE_TEXT, NOTICE_WAIT_MS));

      await test.step('AND every file is drawn', async (): Promise<void> => graphProbe.expectNodeCount(LONE_OPEN_COUNT));

      await test.step('AND the bar reads the counts again', async (): Promise<void> => graphModules.expectStatus(COUNTS_STATUS));

      await test.step('AND the opening notice was painted before', async (): Promise<void> => graphModulesOpening.expectPainted());
    }
  );

  test(
    'GIVEN 5000 files whose full layout takes too long, Expand all says the files are opening, then draws the folder grid, and its SVG holds every name',
    { annotation: D6 },
    async ({
      graphExport,
      graphGrouping,
      graphHost,
      graphLook,
      graphModules,
      graphModulesHost,
      graphPage,
      graphPointer,
      graphProbe,
      graphSvg,
      page
    }): Promise<void> => {
      test.slow();

      await test.step('WHEN the 5000-file package is shown with its folders closed', async (): Promise<void> => {
        await graphPage.open({ workers: 'held' });
        await graphLook.applyTheme(THEME_DARK_STUB);
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphGrouping.releaseWorker();
        await graphModulesHost.sendShowModules('app');
        await graphModulesHost.answerModules(modulesAtCapOf());
        await graphProbe.expectNodeCount(CLOSED_COUNT);
      });

      await test.step('AND the worker is held', async (): Promise<void> => graphGrouping.holdWorker());

      await test.step('AND Expand all is pressed', async (): Promise<void> => graphModules.pressExpandAll());

      await test.step('THEN the bar says the files are opening, with the folders still closed', async (): Promise<void> => {
        await graphModules.expectStatus(OPENING_STATUS);
        await graphProbe.expectNodeCount(CLOSED_COUNT);
      });

      await test.step('AND a picture of the bar is attached', async (): Promise<void> =>
        attachShot(graphModules.bar, 'opening-bar.png'));

      await test.step('AND the notice says the full layout took too long', async (): Promise<void> =>
        graphPage.expectFallbackNotice(TIMEOUT_NOTICE_TEXT, NOTICE_WAIT_MS));

      await test.step('AND the bar reads the counts again', async (): Promise<void> => graphModules.expectStatus(COUNTS_STATUS));

      await test.step('AND every file is drawn, with the slow notice', async (): Promise<void> => {
        await graphProbe.expectNodeCount(OPEN_COUNT);
        await graphModules.expectSlow(true);
      });

      await test.step('AND a picture of the fitted grid is attached', async (): Promise<void> => {
        await graphPointer.waitForQuietCanvas();
        await attachShot(page, 'expanded-grid.png');
      });

      await test.step('WHEN Export image is pressed', async (): Promise<void> => graphExport.press());

      const svg = await test.step('THEN one SVG is posted', async (): Promise<string> => graphExport.expectOneSvg());

      await test.step('WHEN the SVG is saved and opened from disk', async (): Promise<void> =>
        graphSvg.openCloseUp('expanded-svg', svg));

      await test.step('THEN it draws 5000 file names and 250 folder names', async (): Promise<void> => {
        await graphSvg.expectTexts(FILE_NAME, 5000);
        await graphSvg.expectTexts(FOLDER_NAME, 250);
      });

      await test.step('AND its longest side is at most twice its shortest', async (): Promise<void> => graphSvg.expectSidesWithin(2));
    }
  );
});
