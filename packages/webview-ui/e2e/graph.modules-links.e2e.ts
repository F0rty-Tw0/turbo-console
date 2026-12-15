import { DENSE_D9_IDS, DENSE_GRAPH_ID, DENSE_GRAPH_OPEN_IDS, DENSE_SRC_ID, DENSE_SRC_OPEN_IDS } from './common/graph-modules.const.ts';
import { test } from './graph-modules.fixture.ts';
import { MODULES_DENSE_STUB } from './test/stubs/graph-modules.stub.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';

const MODULES = { description: '2026-11-22-package-modules-graph spec 7.4', type: 'requirement' };

/** The links `MODULES_DENSE_STUB` rolls up to between the cards drawn with src/graph expanded. */
const DENSE_LINK_COUNT = 33;

test.describe('FEATURE: package modules links draw as plain lines', () => {
  test(
    'GIVEN a dense package with its graph folder expanded, every link is a bezier at card depth, as a package edge',
    { annotation: MODULES },
    async ({ graphCanvas, graphHost, graphList, graphModules, graphModulesHost, graphModulesLinks, graphPage }): Promise<void> => {
      await test.step('WHEN the dense app is shown in modules mode', async (): Promise<void> => {
        await graphPage.open();
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphList.pick('app');
        await graphModules.pressShowModules();
        await graphModulesHost.answerModules(MODULES_DENSE_STUB);
        await graphModules.expectIds(DENSE_D9_IDS);
      });

      await test.step('AND the src card is tapped', async (): Promise<void> => {
        await graphCanvas.tapNode(DENSE_SRC_ID);
        await graphModules.expectIds(DENSE_SRC_OPEN_IDS);
      });

      await test.step('AND the src/graph card is tapped', async (): Promise<void> => graphCanvas.tapNode(DENSE_GRAPH_ID));

      await test.step('THEN its seven layer folders are drawn as cards inside it', async (): Promise<void> =>
        graphModules.expectIds(DENSE_GRAPH_OPEN_IDS));

      await test.step('AND every link is drawn as a plain bezier at card depth', async (): Promise<void> =>
        graphModulesLinks.expectEveryLinkPlain(DENSE_LINK_COUNT));
    }
  );
});
