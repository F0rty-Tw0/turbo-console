import { TYPES_LABEL } from './common/graph-modules.const.ts';
import { test } from './graph-modules.fixture.ts';
import { MODULES_LOOP_STUB } from './test/stubs/graph-modules.stub.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { THEME_DARK_STUB } from './test/stubs/graph-theme.stub.ts';

const CIRCULAR = { description: '2026-12-24-modules-circular-imports', type: 'requirement' };

/** `THEME_DARK_STUB`'s warning colour, `#cca700`. */
const WARNING = 'rgb(204,167,0)';

/** `THEME_DARK_STUB`'s focus border, `#0078d4`. */
const SELECTED = 'rgb(0,120,212)';

/** The highlight fallback `#1a85ff`, as no theme stub sets `--vscode-charts-blue`. */
const HIGHLIGHTED = 'rgb(26,133,255)';

const SRC = 'dir:src';

const INDEX = 'file:index.ts';

const A = 'file:src/a.ts';

const B = 'file:src/b.ts';

const C = 'file:src/c.ts';

const LOOP_LINKS = [`${A}→${B}`, `${B}→${A}`];

const ONE_LOOP_TEXT = '1 circular import in 2 files';

const NO_LOOP_TEXT = 'No circular imports';

test.describe('FEATURE: circular imports in the package modules view', () => {
  test(
    'GIVEN a package whose a.ts and b.ts import each other, one way type-only, the loop is marked and counted',
    { annotation: CIRCULAR },
    async ({
      graphCanvas,
      graphHost,
      graphList,
      graphLook,
      graphModules,
      graphModulesCircular,
      graphModulesHost,
      graphPage
    }): Promise<void> => {
      await test.step('WHEN the package is shown in modules mode', async (): Promise<void> => {
        await graphPage.open();
        await graphLook.applyTheme(THEME_DARK_STUB);
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphList.pick('app');
        await graphModules.pressShowModules();
        await graphModulesHost.answerModules(MODULES_LOOP_STUB);
        await graphModules.expectIds(['dir:', SRC, INDEX]);
      });

      await test.step('THEN the closed src card alone is in the warning colour', async (): Promise<void> => {
        await graphModulesCircular.expectCardsIn(WARNING, [SRC]);
        await graphModulesCircular.expectLinksIn(WARNING, []);
      });

      await test.step('AND the bar counts the loop', async (): Promise<void> =>
        graphModulesCircular.expectCircularText(ONE_LOOP_TEXT));

      await test.step('WHEN src is opened', async (): Promise<void> => {
        await graphCanvas.tapNode(SRC);
        await graphModules.expectIds(['dir:', SRC, INDEX, A, B, C]);
      });

      await test.step('THEN a, b and the two links between them alone are in the warning colour', async (): Promise<void> => {
        await graphModulesCircular.expectCardsIn(WARNING, [A, B]);
        await graphModulesCircular.expectLinksIn(WARNING, LOOP_LINKS);
      });

      await test.step('WHEN Type-only imports is unchecked', async (): Promise<void> => graphModules.setShown(TYPES_LABEL, false));

      await test.step('THEN nothing is in the warning colour and the bar reads No circular imports', async (): Promise<void> => {
        await graphModulesCircular.expectCircularText(NO_LOOP_TEXT);
        await graphModulesCircular.expectCardsIn(WARNING, []);
        await graphModulesCircular.expectLinksIn(WARNING, []);
      });

      await test.step('WHEN Type-only imports is checked again', async (): Promise<void> => graphModules.setShown(TYPES_LABEL, true));

      await test.step('THEN the bar counts the loop again', async (): Promise<void> =>
        graphModulesCircular.expectCircularText(ONE_LOOP_TEXT));

      await test.step('WHEN a is selected', async (): Promise<void> => {
        await graphCanvas.tapNode(A);
        await graphModules.expectState(A, 'selected');
      });

      await test.step('THEN a has the selection border, b and the loop links keep the warning colour', async (): Promise<void> => {
        await graphModulesCircular.expectCardsIn(SELECTED, [A]);
        await graphModulesCircular.expectCardsIn(WARNING, [B]);
        await graphModulesCircular.expectLinksIn(WARNING, LOOP_LINKS);
      });

      await test.step('AND the neighbours outside the loop are blue', async (): Promise<void> => {
        await graphModulesCircular.expectCardsIn(HIGHLIGHTED, [INDEX, C]);
        await graphModulesCircular.expectLinksIn(HIGHLIGHTED, [`${INDEX}→${A}`, `${A}→${C}`]);
      });

      await test.step('WHEN the selection is cleared', async (): Promise<void> => {
        await graphCanvas.tapBackground();
        await graphModules.expectState(A, 'normal');
      });

      await test.step('THEN a is back in the warning colour', async (): Promise<void> =>
        graphModulesCircular.expectCardsIn(WARNING, [A, B]));

      await test.step('WHEN src is closed', async (): Promise<void> => {
        await graphModules.tapBoxTitle(SRC);
        await graphModules.expectIds(['dir:', SRC, INDEX]);
      });

      await test.step('THEN the src card alone is in the warning colour again', async (): Promise<void> => {
        await graphModulesCircular.expectCardsIn(WARNING, [SRC]);
        await graphModulesCircular.expectLinksIn(WARNING, []);
      });
    }
  );
});
