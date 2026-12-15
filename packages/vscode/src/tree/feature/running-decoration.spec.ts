import { beforeEach, describe, expect, it, vi } from 'vitest';

import { registerRunningDecoration } from './running-decoration.ts';

type UriParts = { readonly scheme: string; readonly path: string };

type Provider = { readonly provideFileDecoration: (uri: UriParts) => unknown };

/** `vscode` exists only inside the editor, so the module is replaced here by what `running-decoration.ts` uses. */
const editor = vi.hoisted(() => {
  const spies = { registerFileDecorationProvider: vi.fn<(provider: Provider) => void>() };

  return spies;
});

vi.mock('vscode', () => {
  class ThemeColor {
    public readonly id: string;

    public constructor(id: string) {
      this.id = id;
    }
  }

  class FileDecoration {
    public readonly badge: string;
    public readonly tooltip: string;
    public readonly color: ThemeColor;

    public constructor(badge: string, tooltip: string, color: ThemeColor) {
      this.badge = badge;
      this.tooltip = tooltip;
      this.color = color;
    }
  }
  const module = { ThemeColor, FileDecoration, window: editor };

  return module;
});

const decorationOf = (uri: UriParts): unknown => editor.registerFileDecorationProvider.mock.calls[0]?.[0].provideFileDecoration(uri);

describe('FEATURE: running row decoration', () => {
  beforeEach(() => {
    editor.registerFileDecorationProvider.mockReset();
    registerRunningDecoration();
  });

  describe('GIVEN the uri of a running row', () => {
    it('WHEN it is decorated THEN it gets a dot and the color its path names', () => {
      const decoration = decorationOf({ scheme: 'turbo-console-running', path: '/charts.green' });

      expect(decoration).toMatchObject({ badge: '●', tooltip: 'Running' });
      expect(decoration).toHaveProperty('color.id', 'charts.green');
    });
  });

  describe.each(['file', 'turbo-console-icon', 'git'])('GIVEN a %s uri', (scheme) => {
    it('WHEN it is decorated THEN it is left alone', () => {
      expect(decorationOf({ scheme, path: '/charts.green' })).toBeUndefined();
    });
  });
});
