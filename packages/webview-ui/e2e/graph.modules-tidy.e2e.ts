import { BACK_LABEL } from './common/graph-modules.const.ts';
import { test } from './graph-modules.fixture.ts';
import { MODULES_DENSE_STUB } from './test/stubs/graph-modules.stub.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { FIT_LABEL, TIDY_LABEL } from '../src/graph/common/graph.const.ts';

const TIDY = { description: '2026-12-15-modules-tidy-lines', type: 'requirement' };

const SRC_ID = 'dir:src';

const GRAPH_ID = 'dir:src/graph';

/** The file card the tests select before the press. */
const PICKED_ID = 'file:index.ts';

const PACKAGE_IDS = ['app', 'lib', 'ui'];

const LAYERS = ['common', 'data-access', 'domain-logic', 'feature', 'test', 'ui', 'utils'];

const LAYER_IDS = LAYERS.map((name): string => `${GRAPH_ID}/${name}`);

const SRC_CARD_IDS = ['file:src/main.ts', 'dir:src/bridge', 'dir:src/details', 'dir:src/shared', 'dir:src/styles'];

/** The first view: only the root is open. */
const ROOT_OPEN_IDS = ['dir:', SRC_ID, PICKED_ID, 'pkg:lib'];

const SRC_OPEN_IDS = ['dir:', SRC_ID, PICKED_ID, ...SRC_CARD_IDS, GRAPH_ID, 'pkg:lib'];

/** The cards drawn with `src` and `src/graph` open; those two and the root are boxes round them. */
const CARD_IDS = [PICKED_ID, ...SRC_CARD_IDS, 'file:src/graph/graph.ts', ...LAYER_IDS, 'pkg:lib'];

const GRAPH_OPEN_IDS = ['dir:', SRC_ID, GRAPH_ID, ...CARD_IDS];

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
        await graphModules.expectIds(ROOT_OPEN_IDS);
      });

      await test.step('AND the src and src/graph cards are tapped open', async (): Promise<void> => {
        await graphCanvas.tapNode(SRC_ID);
        await graphModules.expectIds(SRC_OPEN_IDS);
        await graphCanvas.tapNode(GRAPH_ID);
        await graphModules.expectIds(GRAPH_OPEN_IDS);
      });

      await test.step('AND the view is fitted and index.ts selected', async (): Promise<void> => {
        await graphPage.pressButton(FIT_LABEL);
        await graphCanvas.tapNode(PICKED_ID);
        await graphModules.expectState(PICKED_ID, 'selected');
        await graphModulesTidy.rememberCards(CARD_IDS);
      });

      const camera = await graphModules.camera();

      await test.step('THEN Tidy lines shows', async (): Promise<void> => graphToolbar.expectTidyShown(true));

      await test.step('WHEN Tidy lines is pressed', async (): Promise<void> => graphPage.pressButton(TIDY_LABEL));

      await test.step('THEN a card moves', async (): Promise<void> => graphModulesTidy.expectCardMoved());

      await test.step('AND no two cards overlap', async (): Promise<void> => graphModulesTidy.expectCardsApart());

      await test.step('AND the camera stays', async (): Promise<void> => graphModules.expectCamera(camera));

      await test.step('AND index.ts stays selected', async (): Promise<void> => graphModules.expectState(PICKED_ID, 'selected'));

      await test.step('AND no positions are posted', async (): Promise<void> => graphModulesTidy.expectNoPositionsPosted());

      await test.step('WHEN Back is pressed', async (): Promise<void> => graphModules.pressBar(BACK_LABEL));

      await test.step('THEN the package cards stand where they stood', async (): Promise<void> =>
        graphModulesTidy.expectPackagesStand());
    }
  );
});
