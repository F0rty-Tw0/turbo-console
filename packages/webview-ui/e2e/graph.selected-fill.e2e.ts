import type { GraphReady } from '../src/bridge/common/graph-state.type.ts';
import { test } from './graph-task.fixture.ts';
import { DETAILS_STUB } from './test/stubs/graph-details.stub.ts';
import { DIAMOND_CHAIN_CACHED_STUB } from './test/stubs/graph-state.stub.ts';
import { THEME_DARK_2026_STUB, THEME_LIGHT_2026_STUB } from './test/stubs/graph-theme-2026.stub.ts';
import { THEME_DARK_STUB, THEME_HC_STUB, THEME_LIGHT_STUB } from './test/stubs/graph-theme.stub.ts';
import { targetLikeState } from './test/utils/graph-target-like.spec.util.ts';

const D6 = { description: '2026-10-26-u2-quick-wins D6', type: 'requirement' };

const THEMES = [
  [
    'GIVEN the dark theme, a selected package fills with the list selection colour, or the editor background without one',
    THEME_DARK_STUB
  ],
  [
    'GIVEN the light theme, a selected package fills with the list selection colour, or the editor background without one',
    THEME_LIGHT_STUB
  ],
  [
    'GIVEN the high contrast theme, a selected package fills with the list selection colour, or the editor background without one',
    THEME_HC_STUB
  ],
  [
    'GIVEN the Dark 2026 theme, a selected package fills with the list selection colour, or the editor background without one',
    THEME_DARK_2026_STUB
  ],
  [
    'GIVEN the Light 2026 theme, a selected package fills with the list selection colour, or the editor background without one',
    THEME_LIGHT_2026_STUB
  ]
] as const;

const FIT_STATES: [string, GraphReady][] = [
  ['GIVEN the details graph, every package label drawn bold fits inside its selected border', DETAILS_STUB],
  ['GIVEN the target-like graph, every package label drawn bold fits inside its selected border', targetLikeState()]
];

const namesOf = (state: GraphReady): string[] => state.packages.map((pkg): string => pkg.name);

test.describe('FEATURE: selected node fill', () => {
  for (const [title, theme] of THEMES) {
    test(title, { annotation: D6 }, async ({ graphCanvas, graphHost, graphLook, graphPage, graphSelection }): Promise<void> => {
      await test.step('WHEN the diamond is drawn in the theme', async (): Promise<void> => {
        await graphPage.open();
        await graphHost.sendState(DIAMOND_CHAIN_CACHED_STUB);
        await graphLook.applyTheme(theme);
      });

      await test.step('AND web is tapped', async (): Promise<void> => graphCanvas.tapNode('web'));

      await test.step('THEN the inside of web is the selected fill', async (): Promise<void> =>
        graphSelection.expectFill('web', theme.expected.selectedFill));
    });
  }

  for (const [title, state] of FIT_STATES) {
    test(title, { annotation: D6 }, async ({ graphHost, graphPage, graphSelection }): Promise<void> => {
      await test.step('WHEN the graph is drawn', async (): Promise<void> => {
        await graphPage.open();
        await graphHost.sendState(state);
      });

      await test.step('THEN each bold label is no wider than its node less both selected borders', async (): Promise<void> =>
        graphSelection.expectBoldLabelsFit(namesOf(state)));
    });
  }
});
