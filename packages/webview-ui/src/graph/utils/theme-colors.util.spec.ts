import { describe, expect, it } from 'vitest';

import { FALLBACK_COLORS } from '../common/graph.const.ts';
import type { SelectionColors, ThemeColors } from '../common/theme-colors.type.ts';
import { cssVariableReaderMock } from '../test/mocks/css-variable-reader.mock.ts';
import { contrastRatioOf } from './contrast.util.ts';
import { themeColorsOf } from './theme-colors.util.ts';

/** The editor's warning colour, which a circular import takes. */
const WARNING_VARIABLE = '--vscode-editorWarning-foreground';

/** The git modified colour the affected halo takes. */
const GIT_VARIABLE = '--vscode-gitDecoration-modifiedResourceForeground';

const DARK: Record<string, string> = {
  '--vscode-editor-background': '#1f1f1f',
  '--vscode-foreground': '#cccccc',
  '--vscode-descriptionForeground': '#9d9d9d',
  '--vscode-focusBorder': '#0078d4',
  '--vscode-charts-blue': '#3794ff',
  '--vscode-contrastBorder': '',
  '--vscode-panel-border': '#2b2b2b',
  '--vscode-charts-yellow': '#cca700',
  '--vscode-charts-green': '#89d185',
  '--vscode-testing-iconPassed': '#73c991',
  '--vscode-testing-iconFailed': '#f14c4c',
  '--vscode-errorForeground': '#f85149',
  '--vscode-charts-purple': '#b180d7',
  '--vscode-list-activeSelectionBackground': '#04395e',
  '--vscode-list-activeSelectionForeground': '#ffffff',
  '--vscode-input-background': '#313131',
  '--vscode-input-border': '#3c3c3c',
  [GIT_VARIABLE]: '#e2c08d',
  [WARNING_VARIABLE]: '#d7ba7d'
};

/** `THEME_HC_STUB`'s colours over the dark rows: white label and edges, the `#6fc3df` contrast border, a black editor. */
const HC_STUB: Record<string, string> = {
  ...DARK,
  '--vscode-editor-background': '#000000',
  '--vscode-foreground': '#ffffff',
  '--vscode-descriptionForeground': '#ffffff',
  '--vscode-contrastBorder': '#6fc3df'
};

/** `HC_STUB` as VS Code's High Contrast theme leaves it: no list selection colours. */
const HC_STUB_UNSELECTED: Record<string, string> = {
  ...HC_STUB,
  '--vscode-list-activeSelectionBackground': '',
  '--vscode-list-activeSelectionForeground': ''
};

const DARK_RUNS: ThemeColors['runs'] = {
  running: '#cca700',
  continuous: '#89d185',
  passed: '#73c991',
  failed: '#f14c4c',
  stopped: '#9d9d9d',
  'failed-to-start': '#f85149'
};

const DARK_SELECTION: SelectionColors = { fill: '#04395e', label: '#ffffff' };

const DARK_COLORS: ThemeColors = {
  background: '#1f1f1f',
  label: '#cccccc',
  edge: '#9d9d9d',
  selected: '#0078d4',
  highlighted: '#3794ff',
  circular: '#d7ba7d',
  frame: '#2b2b2b',
  cached: '#b180d7',
  runs: DARK_RUNS,
  selection: DARK_SELECTION,
  dimmedOpacity: 0.25,
  affected: '#e2c08d',
  cardFill: '#313131',
  cardFrame: '#3c3c3c'
};

describe('FEATURE: themeColorsOf', () => {
  describe('GIVEN a dark theme with no contrast border', () => {
    it('WHEN the colours are read THEN each comes from its theme variable and the frame from panel-border', () => {
      const colors = themeColorsOf(cssVariableReaderMock(DARK));

      expect(colors).toStrictEqual(DARK_COLORS);
    });

    it('WHEN the colours are read THEN only the nineteen theme variables are read', () => {
      const read: string[] = [];

      themeColorsOf(cssVariableReaderMock(DARK, read));

      expect(new Set(read)).toStrictEqual(new Set(Object.keys(DARK)));
    });
  });

  describe('GIVEN no warning colour', () => {
    it('WHEN the colours are read THEN circular is the fallback', () => {
      const noWarning = { ...DARK, [WARNING_VARIABLE]: '' };

      const colors = themeColorsOf(cssVariableReaderMock(noWarning));

      expect(colors.circular).toBe('#bf8803');
    });
  });

  describe('GIVEN a warning colour with alpha', () => {
    it('WHEN the colours are read THEN circular is that colour laid over the background', () => {
      const translucent = { ...DARK, [WARNING_VARIABLE]: '#ffffff80', '--vscode-editor-background': '#000000' };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.circular).toBe('rgb(128, 128, 128)');
    });
  });

  describe('GIVEN no git modified colour', () => {
    it('WHEN the colours are read THEN affected is the fallback', () => {
      const noGit = { ...DARK, [GIT_VARIABLE]: '' };

      const colors = themeColorsOf(cssVariableReaderMock(noGit));

      expect(colors.affected).toBe(FALLBACK_COLORS.affected);
    });
  });

  describe('GIVEN a high contrast theme', () => {
    it('WHEN the colours are read THEN the contrast border is the frame', () => {
      const highContrast = { ...DARK, '--vscode-contrastBorder': '#6fc3df' };

      const colors = themeColorsOf(cssVariableReaderMock(highContrast));

      expect(colors.frame).toBe('#6fc3df');
    });
  });

  describe('GIVEN no contrast border', () => {
    it('WHEN the colours are read THEN dimmed elements keep 0.25', () => {
      const colors = themeColorsOf(cssVariableReaderMock(DARK));

      expect(colors.dimmedOpacity).toBe(0.25);
    });
  });

  describe('GIVEN the high contrast stub', () => {
    it('WHEN the colours are read THEN dimmed elements rise to 0.55, where the frame reads 3.3:1', () => {
      const colors = themeColorsOf(cssVariableReaderMock(HC_STUB));

      expect(colors.dimmedOpacity).toBe(0.55);
    });
  });

  describe('GIVEN a blank contrast border', () => {
    it('WHEN the colours are read THEN panel-border is the frame', () => {
      const blankBorder = { ...DARK, '--vscode-contrastBorder': '   ' };

      const colors = themeColorsOf(cssVariableReaderMock(blankBorder));

      expect(colors.frame).toBe('#2b2b2b');
    });
  });

  describe.each([
    ['#9d9d9d80', 'rgb(94, 94, 94)'],
    ['#ccc8', 'rgb(123, 123, 123)']
  ])('GIVEN the stopped colour %s with alpha', (hex, opaque) => {
    it(`WHEN the colours are read THEN it reads as ${opaque}, laid over the editor background`, () => {
      const translucent = { ...DARK, '--vscode-descriptionForeground': hex };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.runs.stopped).toBe(opaque);
    });
  });

  describe('GIVEN every variable blank', () => {
    it('WHEN the colours are read THEN they are the fallback colours', () => {
      const colors = themeColorsOf(cssVariableReaderMock({}));

      expect(colors).toStrictEqual(FALLBACK_COLORS);
    });

    it('WHEN the colours are read THEN continuous is the Light Modern charts green', () => {
      const colors = themeColorsOf(cssVariableReaderMock({}));

      expect(colors.runs.continuous).toBe('#388a34');
    });

    it('WHEN the colours are read THEN stopped is the description fallback, as the edge is', () => {
      const colors = themeColorsOf(cssVariableReaderMock({}));

      expect(colors.runs.stopped).toBe('#717171');
      expect(colors.runs.stopped).toBe(colors.edge);
    });
  });

  /** `descriptionForeground` is `transparent(foreground, 0.7)` in both high contrast themes, which set none. contrastRatioOf ignores alpha, so each is blended over its background first. Source: https://github.com/microsoft/vscode/blob/8d97209dc20dfbd60430243dbeac80149f87087a/src/vs/platform/theme/common/colors/baseColors.ts */
  const HC_DESCRIPTION = '#b3b3b3'; // foreground #FFFFFF: 0.7 * 255 + 0.3 * 0 = 178.5 over black
  const HC_LIGHT_DESCRIPTION = '#696969'; // foreground #292929: 0.7 * 41 + 0.3 * 255 = 105 over white

  /** Values from the VS Code 1.141 theme-defaults themes (descriptionForeground on editor.background, following `include`); High Contrast and High Contrast Light set neither descriptionForeground nor, for the latter, editor.background, so they take the baseColors defaults. */
  describe.each([
    ['Light Modern', '#3b3b3b', '#ffffff'],
    ['Dark Modern', '#9d9d9d', '#1f1f1f'],
    ['High Contrast', HC_DESCRIPTION, '#000000'],
    ['High Contrast Light', HC_LIGHT_DESCRIPTION, '#ffffff'],
    ['Dark 2026', '#8c8c8c', '#121314'],
    ['Light 2026', '#606060', '#ffffff'],
    ['fallback (Light+ default)', '#717171', '#ffffff']
  ])('GIVEN %s', (_, foreground, background) => {
    it('THEN stopped (descriptionForeground) on the editor background is at least 3:1', () => {
      expect(contrastRatioOf(foreground, background)).toBeGreaterThanOrEqual(3);
    });
  });

  describe('GIVEN a selection fill with alpha', () => {
    it.each([
      ['Dark 2026', '#FFFFFF22', '#121314', 'rgb(50, 50, 51)'],
      ['Light 2026', '#00000025', '#ffffff', 'rgb(218, 218, 218)'],
      ['Dark 2026 as VS Code hands it to a webview', 'rgba(255, 255, 255, 0.13)', '#121314', 'rgb(49, 50, 51)']
    ])('WHEN the %s fill %s over %s is read THEN it is the opaque %s', (_, fill, background, expected) => {
      const translucent = { ...DARK, '--vscode-list-activeSelectionBackground': fill, '--vscode-editor-background': background };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.selection?.fill).toBe(expected);
    });
  });

  describe.each([
    ['the fill', '--vscode-list-activeSelectionBackground'],
    ['the label', '--vscode-list-activeSelectionForeground']
  ])('GIVEN only %s of the selection blank', (_, name) => {
    it('WHEN the colours are read THEN there is no selection colour', () => {
      const halfSet = { ...DARK, [name]: '' };

      const colors = themeColorsOf(cssVariableReaderMock(halfSet));

      expect(colors.selection).toBeNull();
    });
  });

  describe('GIVEN both selection colours blank', () => {
    it('WHEN the colours are read THEN there is no selection colour', () => {
      const colors = themeColorsOf(cssVariableReaderMock(HC_STUB_UNSELECTED));

      expect(colors.selection).toBeNull();
    });
  });

  describe('GIVEN blank input variables', () => {
    it('WHEN the colours are read THEN the card takes the editor background and the panel border', () => {
      const blank = { ...DARK, '--vscode-input-background': '', '--vscode-input-border': '' };

      const colors = themeColorsOf(cssVariableReaderMock(blank));

      expect([colors.cardFill, colors.cardFrame]).toStrictEqual(['#1f1f1f', '#2b2b2b']);
    });
  });

  describe('GIVEN a contrast border and a different input border', () => {
    it('WHEN the colours are read THEN the card frame is the contrast border', () => {
      const highContrast = { ...DARK, '--vscode-contrastBorder': '#6fc3df' };

      const colors = themeColorsOf(cssVariableReaderMock(highContrast));

      expect(colors.cardFrame).toBe('#6fc3df');
    });
  });

  describe('GIVEN an input border with alpha', () => {
    it.each([
      ['Light 2026', '#D8D8D866', '#ffffff', 'rgb(239, 239, 239)'],
      ['Light 2026 as VS Code hands it to a webview', 'rgba(216, 216, 216, 0.4)', '#ffffff', 'rgb(239, 239, 239)'],
      ['dark', '#d8d8d866', '#1f1f1f', 'rgb(105, 105, 105)']
    ])('WHEN the %s border %s over %s is read THEN the card frame is the opaque %s', (_, border, background, expected) => {
      const translucent = { ...DARK, '--vscode-input-border': border, '--vscode-editor-background': background };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.cardFrame).toBe(expected);
    });
  });

  describe('GIVEN a focus border with alpha', () => {
    it.each([
      ['Dark 2026', '#3994BCB3', '#121314', 'rgb(45, 110, 138)'],
      ['Dark 2026 as VS Code hands it to a webview', 'rgba(57, 148, 188, 0.7)', '#121314', 'rgb(45, 109, 138)']
    ])('WHEN the %s border %s over %s is read THEN selected is the opaque %s', (_, border, background, expected) => {
      const translucent = { ...DARK, '--vscode-focusBorder': border, '--vscode-editor-background': background };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.selected).toBe(expected);
    });
  });

  describe('GIVEN the high contrast description colour, the foreground at 0.7, as VS Code hands it to a webview', () => {
    const translucent = { ...HC_STUB, '--vscode-descriptionForeground': 'rgba(255, 255, 255, 0.7)' };

    it('WHEN the colours are read THEN the edge is the opaque blend over the black editor', () => {
      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.edge).toBe('rgb(179, 179, 179)');
    });

    it('WHEN the colours are read THEN stopped is the opaque blend over the black editor', () => {
      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.runs.stopped).toBe('rgb(179, 179, 179)');
    });
  });

  describe('GIVEN the Dark+ panel border #80808059', () => {
    it('WHEN the colours are read THEN the frame is the opaque blend over the dark editor', () => {
      const translucent = { ...DARK, '--vscode-panel-border': '#80808059' };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.frame).toBe('rgb(65, 65, 65)');
    });
  });

  describe('GIVEN an input background with alpha', () => {
    it('WHEN the colours are read THEN the card fill is laid over the editor background', () => {
      const translucent = { ...DARK, '--vscode-input-background': '#ffffff1a' };

      const colors = themeColorsOf(cssVariableReaderMock(translucent));

      expect(colors.cardFill).toBe('rgb(54, 54, 54)');
    });
  });

  describe('GIVEN a value with surrounding spaces', () => {
    it('WHEN the colours are read THEN it is trimmed', () => {
      const padded = { ...DARK, '--vscode-foreground': '  #fff ' };

      const colors = themeColorsOf(cssVariableReaderMock(padded));

      expect(colors.label).toBe('#fff');
    });
  });
});
