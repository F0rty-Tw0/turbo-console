import * as vscode from 'vscode';

import type { PackageRow, PickItem } from '../common/picker.type.ts';
import { isFoundAsShown, packageRows } from '../utils/package-path.util.ts';

/**
 * A quick pick of packages that typing filters by name or by folder path, however the path is spelled. The editor's filter
 * matches the name and the path as shown; `packageRows` marks the rows it would miss. Resolves with the row accepted, or
 * `undefined` when the pick is closed.
 */
export const pickPackage = async (items: PickItem[], placeholder: string): Promise<PickItem | undefined> => {
  const answer = new Promise<PickItem | undefined>((resolve) => {
    const pick = vscode.window.createQuickPick<PackageRow>();
    let hasMarks = false;
    let text = '';

    const update = (typed: string): void => {
      const rows = packageRows(items, typed);
      const hadMarks = hasMarks;

      text = typed;
      hasMarks = rows.some((row) => row.alwaysShow);

      // New rows reset the highlighted one, so plain typing keeps the rows it has.
      if (hasMarks || hadMarks) pick.items = rows;
    };

    const accept = (): void => {
      const [accepted] = pick.selectedItems;

      if (accepted === undefined) return;

      const isAsShown = isFoundAsShown(accepted, text);

      // The editor lists a marked row until the new rows reach it, so Enter right after an edit can accept one the text no longer finds.
      if (!isAsShown && !accepted.alwaysShow) return;

      resolve(accepted);
      pick.hide();
    };

    const close = (): void => {
      resolve(undefined);
      pick.dispose();
    };

    pick.placeholder = placeholder;
    pick.matchOnDescription = true;
    pick.items = packageRows(items, '');
    pick.onDidChangeValue(update);
    pick.onDidAccept(accept);
    pick.onDidHide(close);
    pick.show();
  });

  return answer;
};
