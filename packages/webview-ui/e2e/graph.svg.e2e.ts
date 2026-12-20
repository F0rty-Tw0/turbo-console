import { mergeTests } from '@playwright/test';

import { FIT_LABEL } from '../src/graph/common/graph.const.ts';
import {
  DENSE_D9_IDS,
  DENSE_GRAPH_ID,
  DENSE_GRAPH_OPEN_COUNTS,
  DENSE_GRAPH_OPEN_IDS,
  DENSE_SRC_ID,
  DENSE_SRC_OPEN_IDS
} from './common/graph-modules.const.ts';
import type { ShotSetup } from './common/graph-shots.type.ts';
import { test as modulesTest } from './graph-modules.fixture.ts';
import { test as svgTest } from './graph-svg.fixture.ts';
import { MODULES_DENSE_STUB } from './test/stubs/graph-modules.stub.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { THEME_DARK_STUB, THEME_LIGHT_STUB } from './test/stubs/graph-theme.stub.ts';
import { closedPanelsSavedState } from './test/utils/graph-shot-state.spec.util.ts';
import { TARGET_LIKE_CHOSEN_TASK, TARGET_LIKE_HUB_TASK } from './test/utils/graph-target-like-tasks.spec.util.ts';
import { targetLikeState } from './test/utils/graph-target-like.spec.util.ts';
import { taskShotSetup } from './test/utils/graph-task-shot.spec.util.ts';

const test = mergeTests(modulesTest, svgTest);

const DARK_TITLES = {
  targetLike: 'GIVEN the target-like graph in the dark theme, its SVG looks like its PNG',
  selected: 'GIVEN one selected package in the dark theme, the SVG dims the others like the PNG',
  taskRuns: 'GIVEN a task graph with run states in the dark theme, its SVG looks like its PNG',
  modules: 'GIVEN a module graph in the dark theme, its SVG looks like its PNG'
} as const;

const LIGHT_TITLES = {
  targetLike: 'GIVEN the target-like graph in the light theme, its SVG looks like its PNG',
  selected: 'GIVEN one selected package in the light theme, the SVG dims the others like the PNG',
  taskRuns: 'GIVEN a task graph with run states in the light theme, its SVG looks like its PNG',
  modules: 'GIVEN a module graph in the light theme, its SVG looks like its PNG'
} as const;

const THEMES = [
  { name: 'dark', theme: THEME_DARK_STUB, titles: DARK_TITLES },
  { name: 'light', theme: THEME_LIGHT_STUB, titles: LIGHT_TITLES }
] as const;

const TARGET_LIKE_STATE = targetLikeState();

const TARGET_LIKE: ShotSetup = {
  state: TARGET_LIKE_STATE,
  saved: closedPanelsSavedState(TARGET_LIKE_STATE.hash),
  cache: 'positions'
};

const TASKS = taskShotSetup();

/** One running and one failed card: a run state fills its card with a gradient. */
const RUNS = { [TARGET_LIKE_CHOSEN_TASK]: 'running', [TARGET_LIKE_HUB_TASK]: 'failed' } as const;

/** Below this zoom the canvas hides a module link's import count. */
const COUNTS_HIDDEN_ZOOM = 0.5;

/**
 * A page smooths text with coloured subpixels where a canvas uses greys, so the same glyph at the same place differs in
 * most of its edge pixels. Both pictures are drawn with grey smoothing; the limit then measures the drawing.
 */
const GREY_TEXT = { args: ['--disable-lcd-text'] };

test.use({ launchOptions: GREY_TEXT });

/**
 * Shares of different pixels measured on 2026-12-16 (Chromium, Windows); the limit is 0.02.
 *
 * | graph       | dark   | light  |
 * | ----------- | ------ | ------ |
 * | target-like | 0.0002 | 0.0002 |
 * | selected    | 0.0033 | 0.0033 |
 * | task-runs   | 0.0020 | 0.0020 |
 * | modules     | 0.0000 | 0.0000 |
 *
 * Coloured text smoothing left on gave up to 0.0186, on the light target-like graph.
 */
test.describe('FEATURE: graph SVG export', () => {
  for (const { name, theme, titles } of THEMES) {
    test(titles.targetLike, async ({ graphShots, graphSvg }): Promise<void> => {
      await test.step('WHEN the graph is drawn', async (): Promise<void> => graphShots.openCached(TARGET_LIKE, theme));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> =>
        graphSvg.compareWithPng(`target-like-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(titles.selected, async ({ graphShots, graphSvg }): Promise<void> => {
      await test.step('WHEN the graph is drawn', async (): Promise<void> => graphShots.openCached(TARGET_LIKE, theme));

      await test.step('AND app-1 is selected', async (): Promise<void> => graphShots.inspect('app-1'));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`selected-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(titles.taskRuns, async ({ graphShots, graphSvg }): Promise<void> => {
      await test.step('WHEN the task graph is drawn', async (): Promise<void> => graphShots.openTasks(TASKS, theme));

      await test.step('AND one task runs and one has failed', async (): Promise<void> => graphShots.sendRuns(RUNS));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`task-runs-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(titles.modules, async ({ graphModulesShots, graphSvg }): Promise<void> => {
      await test.step('WHEN the module graph is drawn', async (): Promise<void> => graphModulesShots.openModules(theme));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`modules-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });
  }

  test('GIVEN a module graph zoomed out until the canvas hides its import counts, its SVG draws every count', async ({
    graphCamera,
    graphCanvas,
    graphHost,
    graphModules,
    graphModulesHost,
    graphPage,
    graphSvg
  }): Promise<void> => {
    await test.step('WHEN the dense app is shown in modules mode', async (): Promise<void> => {
      await graphPage.open();
      await graphHost.sendState(TASK_MODE_STATE_STUB);
      await graphModulesHost.sendShowModules('app');
      await graphModulesHost.answerModules(MODULES_DENSE_STUB);
      await graphModules.expectIds(DENSE_D9_IDS);
    });

    await test.step('AND its src and src/graph cards are opened', async (): Promise<void> => {
      await graphCanvas.tapNode(DENSE_SRC_ID);
      await graphModules.expectIds(DENSE_SRC_OPEN_IDS);
      await graphCanvas.tapNode(DENSE_GRAPH_ID);
      await graphModules.expectIds(DENSE_GRAPH_OPEN_IDS);
    });

    await test.step('AND the graph is fitted and zoomed out', async (): Promise<void> => {
      await graphPage.pressButton(FIT_LABEL);
      await graphCanvas.zoomOutBelow(COUNTS_HIDDEN_ZOOM);
    });

    await test.step('THEN the zoom is below 0.5', async (): Promise<void> => graphCamera.expectZoomBelow(COUNTS_HIDDEN_ZOOM));

    await test.step('WHEN its SVG is saved and opened from disk', async (): Promise<void> => graphSvg.openExport());

    await test.step('THEN every import count is a text in the file', async (): Promise<void> =>
      graphSvg.expectImportCounts(DENSE_GRAPH_OPEN_COUNTS));
  });

  test('GIVEN a drawn graph, an SVG export leaves the canvas as it was', async ({ graphShots, graphSvg }): Promise<void> => {
    await test.step('WHEN the graph is drawn', async (): Promise<void> => graphShots.openCached(TARGET_LIKE, THEME_DARK_STUB));

    await test.step('AND it is exported as SVG and drawn again', async (): Promise<void> => graphSvg.exportBetweenShots());

    await test.step('THEN no pixel of the canvas changed', (): void => graphSvg.expectCanvasUntouched());
  });

  test('GIVEN a saved task graph SVG, the file draws its icons with the font it carries', async ({
    graphShots,
    graphSvg
  }): Promise<void> => {
    await test.step('WHEN the task graph is drawn', async (): Promise<void> => graphShots.openTasks(TASKS, THEME_DARK_STUB));

    await test.step('AND its SVG is saved and opened from disk', async (): Promise<void> => graphSvg.openExport());

    await test.step('THEN the file has loaded the codicon font', async (): Promise<void> => graphSvg.expectIconFontLoaded());

    await test.step('AND an icon looks different without that font', async (): Promise<void> => graphSvg.expectIconDrawnByFont());
  });
});
