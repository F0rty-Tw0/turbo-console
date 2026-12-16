import { expect } from '@playwright/test';

import { IS_MAC_RUNNER } from './common/graph.const.ts';
import type { QuietWindow } from './common/graph.type.ts';
import { test } from './graph-modules.fixture.ts';
import { TASK_MODE_STATE_STUB } from './test/stubs/graph-task-mode.stub.ts';
import { THEME_DARK_STUB } from './test/stubs/graph-theme.stub.ts';
import { attachShot } from './test/utils/attach-shot.spec.util.ts';
import { manyModulesOf } from './test/utils/graph-modules.spec.util.ts';

const D3 = { description: '2026-12-16-module-scan-limit D1-D3', type: 'requirement' };

const SLOW_MAC_REASON = 'the macOS CI job takes about 40 of its 45 minutes';

/** The whole test takes about 35 s on an idle PC; a loaded runner takes several times that. */
const TEST_MS = 240_000;

const FILE_COUNT = 10_000;

const LINKS_PER_FILE = 4;

const IMPORTS_PER_LINK = 3;

const LINK_COUNT = FILE_COUNT * LINKS_PER_FILE;

/** The root box and the 500 closed folders. */
const CLOSED_COUNT = 501;

/** The same with the 10,000 files in their opened folders. */
const OPEN_COUNT = 10_501;

/** The page's own 5 s layout limit and the draw after it, with room for a slow runner. */
const CLOSED_MS = 20_000;

const OPEN_MS = 60_000;

const QUIET: QuietWindow = { quietMs: 1000, timeoutMs: 60_000 };

const EXPORT_MS = 120_000;

/** Characters (32 Mi): this graph's SVG stays under it with one outline per box and passes it with two. */
const ONE_PATH_PER_BOX_MAX = 33_554_432;

const matchCountOf = (text: string, pattern: RegExp): number => Array.from(text.matchAll(pattern)).length;

test.describe('FEATURE: package modules, 10,000 files', () => {
  test(
    'GIVEN 10,000 files with 40,000 links of three imports, Expand all and Export image give one SVG that holds them all',
    { annotation: D3 },
    async ({
      graphExport,
      graphHost,
      graphLook,
      graphModules,
      graphModulesHost,
      graphPage,
      graphPointer,
      graphProbe,
      page
    }): Promise<void> => {
      // eslint-disable-next-line playwright/no-skipped-test -- the macOS CI job has no minute to spare for it
      test.skip(IS_MAC_RUNNER, SLOW_MAC_REASON);
      test.setTimeout(TEST_MS);

      await test.step('WHEN the package is shown with its folders closed', async (): Promise<void> => {
        await graphPage.open();
        await graphLook.applyTheme(THEME_DARK_STUB);
        await graphHost.sendState(TASK_MODE_STATE_STUB);
        await graphModulesHost.sendShowModules('app');
        await graphModulesHost.answerModules(manyModulesOf(FILE_COUNT, LINKS_PER_FILE, IMPORTS_PER_LINK));
        await graphProbe.expectNodeCount(CLOSED_COUNT, CLOSED_MS);
      });

      await test.step('AND Expand all is pressed', async (): Promise<void> => graphModules.pressExpandAll());

      await test.step('THEN every file is drawn', async (): Promise<void> => {
        await graphProbe.expectNodeCount(OPEN_COUNT, OPEN_MS);
        await graphPointer.waitForQuietCanvas(QUIET);
      });

      await test.step('AND a picture of the graph is attached', async (): Promise<void> => attachShot(page, 'expanded-10k.png'));

      await test.step('WHEN Export image is pressed', async (): Promise<void> => graphExport.press());

      const svg = await test.step('THEN one SVG is posted', async (): Promise<string> => graphExport.expectOneSvg(EXPORT_MS));

      await test.step('AND it holds every file name and every import count', (): void => {
        expect(matchCountOf(svg, />f\d\d\.ts<\/text>/gu)).toBe(FILE_COUNT);
        expect(matchCountOf(svg, />3<\/text>/gu)).toBe(LINK_COUNT);
      });

      await test.step('AND each box writes its outline once', (): void => {
        expect(svg.length).toBeLessThan(ONE_PATH_PER_BOX_MAX);
      });
    }
  );
});
