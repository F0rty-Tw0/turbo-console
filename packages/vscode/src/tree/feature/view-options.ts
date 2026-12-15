import * as vscode from 'vscode';

import type { Roots } from '../../roots/common/coordinator.type.ts';
import type { Toggles } from '../../shared/common/scripts-toggle.type.ts';
import type { TreeMode } from '../common/tree-row.type.ts';
import type { ViewOption, ViewState } from '../common/view-options.type.ts';
import { hasScriptsOf } from '../utils/has-scripts.util.ts';
import { viewOptionsOf } from '../utils/view-options.util.ts';

type OptionCommand = {
  readonly command?: string;
};

type OptionItem = vscode.QuickPickItem & OptionCommand;

const OVERLAYS: OptionItem = { label: 'Overlays', kind: vscode.QuickPickItemKind.Separator };

const itemOf = (option: ViewOption): OptionItem => {
  const { label, command } = option;
  const iconPath = new vscode.ThemeIcon(option.icon);
  const description = option.isOn ? 'on' : '';
  const item: OptionItem = { label, description, iconPath, command };

  return item;
};

/**
 * `turboConsole.viewOptions`, the one title button for every choice of the Packages view: VS Code draws no icons in a title's
 * "…" menu, a quick pick does. A pick runs the choice's own command, so the palette and the picker do the same.
 */
export const registerViewOptions = (roots: Roots, toggles: Toggles, modeOf: () => TreeMode): vscode.Disposable => {
  const pickOption = async (): Promise<void> => {
    const state: ViewState = {
      mode: modeOf(),
      hasScripts: hasScriptsOf(roots.all()),
      scriptsShown: toggles.scripts.isShown(),
      scopeShown: toggles.scope.isShown(),
      predictionShown: toggles.prediction.isShown(),
      affectedShown: toggles.affected.isShown()
    };
    const { view, overlays } = viewOptionsOf(state);
    const viewItems = view.map(itemOf);
    const overlayItems = overlays.map(itemOf);
    const items = [...viewItems, OVERLAYS, ...overlayItems];
    const picked = await vscode.window.showQuickPick(items, { placeHolder: 'Change what the Packages view shows' });

    if (picked?.command !== undefined) await vscode.commands.executeCommand(picked.command);
  };

  return vscode.commands.registerCommand('turboConsole.viewOptions', pickOption);
};
