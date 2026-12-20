import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RootStore } from '../../roots/domain-logic/root-store.ts';
import { coordinatorMock } from '../../roots/test/mocks/coordinator.mock.ts';
import type { Toggles } from '../../shared/common/scripts-toggle.type.ts';
import { scriptsToggleMock } from '../../shared/test/mocks/scripts-toggle.mock.ts';
import { ROOT_FOLDER_STUB } from '../test/stubs/root-state.stub.ts';
import { loadedWith, scriptPackageNamed } from '../test/utils/tree-model.spec.util.ts';
import { registerViewOptions } from './view-options.ts';

type ShownIcon = {
  readonly id: string;
};

type ShownItem = {
  readonly label: string;
  readonly description?: string;
  readonly iconPath?: ShownIcon;
  readonly command?: string;
};

/** `vscode` exists only inside the editor, so the module is replaced here by the calls `view-options.ts` makes. */
const editor = vi.hoisted(() => {
  const spies = {
    showQuickPick: vi.fn<(items: ShownItem[], options: unknown) => Promise<ShownItem | undefined>>(),
    executeCommand: vi.fn<(command: string) => Promise<void>>(),
    registerCommand: vi.fn<(name: string, callback: () => Promise<void>) => unknown>()
  };

  return spies;
});

vi.mock('vscode', () => {
  class ThemeIcon {
    public readonly id: string;

    public constructor(id: string) {
      this.id = id;
    }
  }
  const window = { showQuickPick: editor.showQuickPick };
  const commands = { registerCommand: editor.registerCommand, executeCommand: editor.executeCommand };
  const itemKinds = { Separator: -1, Default: 0 };
  const module = { ThemeIcon, window, commands, QuickPickItemKind: itemKinds };

  return module;
});

const toggleOf = (shown: boolean): Toggles['affected'] => {
  const fake = scriptsToggleMock(shown);
  const toggle = { ...fake, dispose: vi.fn() };

  return toggle;
};

const togglesWith = (shown: keyof Toggles): Toggles => {
  const toggles: Toggles = {
    scripts: toggleOf(shown === 'scripts'),
    scope: toggleOf(shown === 'scope'),
    prediction: toggleOf(shown === 'prediction'),
    affected: toggleOf(shown === 'affected')
  };

  return toggles;
};

const rootsWithScripts = (): RootStore => {
  const roots = new RootStore();
  const loaded = loadedWith([scriptPackageNamed('s')]);

  roots.set([ROOT_FOLDER_STUB], coordinatorMock);
  roots.apply(ROOT_FOLDER_STUB.root, loaded);

  return roots;
};

/** The rows of the picker on screen, as label, icon and description. */
const shownRows = (): (string | undefined)[][] => {
  const [items = []] = editor.showQuickPick.mock.calls[0] ?? [];

  return items.map((item) => [item.label, item.iconPath?.id, item.description]);
};

const openPicker = async (): Promise<void> => {
  const [name, callback] = editor.registerCommand.mock.calls[0] ?? [];

  expect(name).toBe('turboConsole.viewOptions');

  await callback?.();
};

describe('FEATURE: View Options picker', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('GIVEN a window with no scripts where only affected is shown', () => {
    beforeEach(() => {
      const toggles = togglesWith('affected');

      registerViewOptions(new RootStore(), toggles, () => 'folders');
    });

    it('WHEN the picker opens THEN each option has its icon, the overlays sit under a separator and affected reads on', async () => {
      await openPicker();

      expect(shownRows()).toStrictEqual([
        ['Show as List', 'list-flat', ''],
        ['Show Package Scopes', 'eye', ''],
        ['Overlays', undefined, undefined],
        ['Show Cache Prediction', 'history', ''],
        ['Hide Affected', 'git-compare', 'on']
      ]);
    });

    it('WHEN an option is picked THEN its own command runs, once', async () => {
      editor.showQuickPick.mockImplementation(async (items) => Promise.resolve(items.at(-1)));

      await openPicker();

      expect(editor.executeCommand).toHaveBeenCalledExactlyOnceWith('turboConsole.hideAffected');
    });

    it('WHEN the picker is closed THEN nothing runs', async () => {
      editor.showQuickPick.mockResolvedValue(undefined);

      await openPicker();

      expect(editor.executeCommand).not.toHaveBeenCalled();
    });
  });

  describe.each<[keyof Toggles, string]>([
    ['scripts', 'Hide Scripts'],
    ['scope', 'Hide Package Scopes'],
    ['prediction', 'Hide Cache Prediction'],
    ['affected', 'Hide Affected']
  ])('GIVEN a list window with scripts where only %s is shown', (shown, label) => {
    it(`WHEN the picker opens THEN it offers folders and scripts, and only ${label} reads on`, async () => {
      const roots = rootsWithScripts();
      const toggles = togglesWith(shown);

      registerViewOptions(roots, toggles, () => 'list');

      await openPicker();

      const rows = shownRows();
      const labels = rows.map(([name]) => name);
      const on = rows.filter(([, , description]) => description === 'on');

      expect(labels[0]).toBe('Show as Folders');
      expect(labels[1]).toMatch(/^(Show|Hide) Scripts$/v);
      expect(on.map(([name]) => name)).toStrictEqual([label]);
    });
  });
});
