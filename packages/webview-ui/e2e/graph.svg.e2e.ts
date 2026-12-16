import type { ShotSetup } from './common/graph-shots.type.ts';
import { test } from './graph-svg.fixture.ts';
import { THEME_DARK_STUB, THEME_LIGHT_STUB } from './test/stubs/graph-theme.stub.ts';
import { closedPanelsSavedState } from './test/utils/graph-shot-state.spec.util.ts';
import { TARGET_LIKE_CHOSEN_TASK, TARGET_LIKE_HUB_TASK } from './test/utils/graph-target-like-tasks.spec.util.ts';
import { targetLikeState } from './test/utils/graph-target-like.spec.util.ts';
import { taskShotSetup } from './test/utils/graph-task-shot.spec.util.ts';

const THEMES = [
  { name: 'dark', theme: THEME_DARK_STUB },
  { name: 'light', theme: THEME_LIGHT_STUB }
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
 * | target-like | 0.0054 | 0.0145 |
 * | selected    | 0.0140 | 0.0139 |
 * | task-runs   | 0.0068 | 0.0057 |
 * | modules     | 0.0076 | 0.0049 |
 *
 * Coloured text smoothing left on gave up to 0.0306, on the light target-like graph.
 */
test.describe('FEATURE: graph SVG export', () => {
  for (const { name, theme } of THEMES) {
    test(`GIVEN the target-like graph in the ${name} theme, its SVG looks like its PNG`, async ({
      graphShots,
      graphSvg
    }): Promise<void> => {
      await test.step('WHEN the graph is drawn', async (): Promise<void> => graphShots.openCached(TARGET_LIKE, theme));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> =>
        graphSvg.compareWithPng(`target-like-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(`GIVEN one selected package in the ${name} theme, the SVG dims the others like the PNG`, async ({
      graphShots,
      graphSvg
    }): Promise<void> => {
      await test.step('WHEN the graph is drawn', async (): Promise<void> => graphShots.openCached(TARGET_LIKE, theme));

      await test.step('AND app-1 is selected', async (): Promise<void> => graphShots.inspect('app-1'));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`selected-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(`GIVEN a task graph with run states in the ${name} theme, its SVG looks like its PNG`, async ({
      graphShots,
      graphSvg
    }): Promise<void> => {
      await test.step('WHEN the task graph is drawn', async (): Promise<void> => graphShots.openTasks(TASKS, theme));

      await test.step('AND one task runs and one has failed', async (): Promise<void> => graphShots.sendRuns(RUNS));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`task-runs-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });

    test(`GIVEN a module graph in the ${name} theme, its SVG looks like its PNG`, async ({
      graphModulesShots,
      graphSvg
    }): Promise<void> => {
      await test.step('WHEN the module graph is drawn', async (): Promise<void> => graphModulesShots.openModules(theme));

      await test.step('AND it is exported as SVG and as PNG', async (): Promise<void> => graphSvg.compareWithPng(`modules-${name}`));

      await test.step('THEN at most 2% of the pixels differ', (): void => graphSvg.expectSameDrawing());
    });
  }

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
