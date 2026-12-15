import * as vscode from 'vscode';

import { RUNNING_ROW_SCHEME } from '../common/running-row.const.ts';

const decorationOf = (uri: vscode.Uri): vscode.FileDecoration | undefined => {
  if (uri.scheme !== RUNNING_ROW_SCHEME) return undefined;

  const color = new vscode.ThemeColor(uri.path.slice(1));

  return new vscode.FileDecoration('●', 'Running', color);
};

/** Colors the text of a running task row and ends it with a dot: a tree row has no background of its own to set. */
export const registerRunningDecoration = (): vscode.Disposable =>
  vscode.window.registerFileDecorationProvider({ provideFileDecoration: decorationOf });
