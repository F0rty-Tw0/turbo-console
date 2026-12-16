import {
  BACK_LABEL,
  DENSE_CARD_IDS,
  DENSE_D9_IDS,
  DENSE_GRAPH_ID,
  DENSE_GRAPH_OPEN_IDS,
  DENSE_SRC_ID,
  DENSE_SRC_OPEN_IDS
} from './common/graph-modules.const.ts';
import { test } from './graph-modules.fixture.ts';
import { MODULES_DENSE_STUB } from './test/stubs/graph-modules.stub.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { FIT_LABEL, TIDY_LABEL } from '../src/graph/common/graph.const.ts';

const TIDY = { description: '2026-12-15-modules-tidy-lines', type: 'requirement' };

/** The file card the tests select before the press. */
const PICKED_ID = 'file:index.ts';

const PACKAGE_IDS = ['app', 'lib', 'ui'];

test.describe('FEATURE: Tidy lines in package modules', () => {
  test(
    'GIVEN a dense package with its graph folder open, Tidy lines moves cards apart from the lines and nothing else',
    { annotation: TIDY },
    async ({
      graphCanvas,
      graphHost,
      graphList,
      graphModules,
      graphModulesHost,
      graphModulesTidy,
      graphPage,
      graphProbe,
      graphToolbar
    }): Promise<void> => {
      await test.step('WHEN the package graph is drawn', async (): Promise<void> => {
        await graphPage.open();
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphProbe.expectNodeIds(PACKAGE_IDS);
        await graphProbe.expectLayoutSettled();
        await graphModulesTidy.rememberPackages();
      });

      await test.step('AND the dense app is shown in modules mode', async (): Promise<void> => {
        await graphList.pick('app');
        await graphModules.pressShowModules();
        await graphModulesHost.answerModules(MODULES_DENSE_STUB);
        await graphModules.expectIds(DENSE_D9_IDS);
      });

      await test.step('AND the src and src/graph cards are tapped open', async (): Promise<void> => {
        await graphCanvas.tapNode(DENSE_SRC_ID);
        await graphModules.expectIds(DENSE_SRC_OPEN_IDS);
        await graphCanvas.tapNode(DENSE_GRAPH_ID);
        await graphModules.expectIds(DENSE_GRAPH_OPEN_IDS);
      });

      await test.step('AND the view is fitted and index.ts selected', async (): Promise<void> => {
        await graphPage.pressButton(FIT_LABEL);
        await graphCanvas.tapNode(PICKED_ID);
        await graphModules.expectState(PICKED_ID, 'selected');
        await graphModulesTidy.rememberCards(DENSE_CARD_IDS);
      });

      await test.step('THEN Tidy lines shows', async (): Promise<void> => graphToolbar.expectTidyShown(true));

      await test.step('WHEN Tidy lines is pressed', async (): Promise<void> => graphPage.pressButton(TIDY_LABEL));

      await test.step('THEN a card moves', async (): Promise<void> => graphModulesTidy.expectCardMoved());

      await test.step('AND no cards or folder frames overlap', async (): Promise<void> =>
        graphModulesTidy.expectCardsAndFramesApart());

      await test.step('AND the camera stays', async (): Promise<void> => graphModulesTidy.expectCameraStays());

      await test.step('AND index.ts stays selected', async (): Promise<void> => graphModules.expectState(PICKED_ID, 'selected'));

      await test.step('AND no positions are posted', async (): Promise<void> => graphModulesTidy.expectNoPositionsPosted());

      await test.step('WHEN Back is pressed', async (): Promise<void> => graphModules.pressBar(BACK_LABEL));

      await test.step('THEN the package cards stand where they stood', async (): Promise<void> =>
        graphModulesTidy.expectPackagesStand());
    }
  );
});
