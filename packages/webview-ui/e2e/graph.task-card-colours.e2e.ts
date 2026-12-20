import type { ThemeStub } from './common/graph-theme.type.ts';
import { test } from './graph-task.fixture.ts';
import { THEME_DARK_2026_STUB, THEME_LIGHT_2026_STUB } from './test/stubs/graph-theme-2026.stub.ts';
import { THEME_DARK_STUB, THEME_HC_STUB, THEME_LIGHT_STUB } from './test/stubs/graph-theme.stub.ts';

const F4 = { description: 'G2-5a spec F4', type: 'requirement' };

type ThemeCase = {
  readonly title: string;
  readonly theme: ThemeStub;
};

const THEMES: ThemeCase[] = [
  {
    title: 'GIVEN the dark theme, an idle task card is filled with the input background and framed by the input border',
    theme: THEME_DARK_STUB
  },
  {
    title: 'GIVEN the light theme, an idle task card is filled with the input background and framed by the input border',
    theme: THEME_LIGHT_STUB
  },
  {
    title: 'GIVEN the high contrast theme, an idle task card is filled with the input background and framed by the input border',
    theme: THEME_HC_STUB
  },
  {
    title: 'GIVEN the Dark 2026 theme, an idle task card is filled with the input background and framed by the input border',
    theme: THEME_DARK_2026_STUB
  },
  {
    title: 'GIVEN the Light 2026 theme, an idle task card is filled with the input background and framed by the input border',
    theme: THEME_LIGHT_2026_STUB
  }
];

test.describe('FEATURE: task card colours', () => {
  for (const { title, theme } of THEMES) {
    test(title, { annotation: F4 }, async ({ graphGlyphs, graphLook }): Promise<void> => {
      await test.step('WHEN the chosen task graph is opened', async (): Promise<void> => graphGlyphs.openChosen());

      await test.step('AND the theme is applied', async (): Promise<void> => graphLook.applyTheme(theme));

      await test.step('THEN the idle card app#build is filled with input.background and framed by input.border', async (): Promise<void> => {
        const { cardFill, cardFrame, label } = theme.expected;

        await graphLook.expectNodeColors('app#build', { fill: cardFill, label, frame: cardFrame });
      });
    });
  }
});
