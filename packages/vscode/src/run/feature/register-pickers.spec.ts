import type { MockInstance } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RootStore } from '../../roots/domain-logic/root-store.ts';
import { coordinatorMock } from '../../roots/test/mocks/coordinator.mock.ts';
import { PACKAGE_NODE_STUB } from '../../tree/test/stubs/workspace-model.stub.ts';
import { loadedWith } from '../../tree/test/utils/tree-model.spec.util.ts';
import { PACKAGE_PLACEHOLDER, TASK_PLACEHOLDER } from '../common/picker.const.ts';
import type { PickItem, PickerPorts } from '../common/picker.type.ts';
import type { CommandRegistry, Disposed } from '../common/run.type.ts';
import { RunSession } from '../domain-logic/run-session.ts';
import { fakeRunPorts } from '../test/utils/fake-run-ports.spec.util.ts';
import { registerPickers } from './register-pickers.ts';

type ShowQuickPick = (items: PickItem[], options: unknown) => Promise<PickItem | undefined>;

/** `vscode` exists only inside the editor, so the module is replaced here by the calls `register-pickers.ts` makes. */
const editor = vi.hoisted(() => {
  const spies = { showQuickPick: vi.fn<ShowQuickPick>() };

  return spies;
});

vi.mock('vscode', () => {
  const window = { showQuickPick: editor.showQuickPick };
  const module = { window };

  return module;
});

describe('FEATURE: run picker commands', () => {
  const pickPackage = vi.fn<PickerPorts['pickPackage']>();
  let run: MockInstance<RunSession['run']>;
  let commands: Map<string, (arg: unknown) => unknown>;

  beforeEach(() => {
    vi.clearAllMocks();
    commands = new Map();

    const session = new RunSession(fakeRunPorts({ terminate: vi.fn() }), []);
    const roots = new RootStore();
    const scripts = { isShown: (): boolean => false };
    const register: CommandRegistry = (name, callback) => {
      const disposed: Disposed = { dispose: vi.fn<() => void>() };

      commands.set(name, callback);

      return disposed;
    };

    run = vi.spyOn(session, 'run').mockResolvedValue(undefined);
    roots.set([{ root: '/one', name: 'one' }], coordinatorMock);
    roots.apply('/one', loadedWith([PACKAGE_NODE_STUB]));
    registerPickers({ control: session, roots, register, scripts, pickPackage });
  });

  describe('GIVEN Run Task… with a task and then a package picked', () => {
    beforeEach(async () => {
      editor.showQuickPick.mockImplementation(async (items) => Promise.resolve(items[0]));
      pickPackage.mockImplementation(async (items) => Promise.resolve(items[0]));

      await commands.get('turboConsole.runTaskPicker')?.(undefined);
    });

    it('WHEN the lists open THEN the package list is the pick that also matches folder paths', () => {
      expect(editor.showQuickPick).toHaveBeenCalledExactlyOnceWith(expect.anything(), { placeHolder: TASK_PLACEHOLDER });
      expect(pickPackage).toHaveBeenCalledExactlyOnceWith(expect.anything(), PACKAGE_PLACEHOLDER);
    });

    it('WHEN the package is picked THEN its task runs', () => {
      expect(run).toHaveBeenCalledOnce();
    });
  });
});
