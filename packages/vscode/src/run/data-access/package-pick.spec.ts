import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PackageRow, PickItem } from '../common/picker.type.ts';
import { pickPackage } from './package-pick.ts';

/** The part of a `vscode.QuickPick` the package pick uses, with the user's side of it (`type`, `accept`, `hide`) as methods. */
class FakePick {
  public matchOnDescription = false;
  public placeholder = '';
  public selectedItems: PackageRow[] = [];
  public isShown = false;
  public readonly dispose = vi.fn<() => void>();
  public readonly itemsSet: PackageRow[][] = [];
  private typed: ((value: string) => void) | null = null;
  private accepted: (() => void) | null = null;
  private hidden: (() => void) | null = null;

  public set items(items: PackageRow[]) {
    this.itemsSet.push(items);
  }

  public onDidChangeValue(listener: (value: string) => void): void {
    this.typed = listener;
  }

  public onDidAccept(listener: () => void): void {
    this.accepted = listener;
  }

  public onDidHide(listener: () => void): void {
    this.hidden = listener;
  }

  public show(): void {
    this.isShown = true;
  }

  public hide(): void {
    this.isShown = false;
    this.hidden?.();
  }

  public type(value: string): void {
    this.typed?.(value);
  }

  public accept(selected: PackageRow[]): void {
    this.selectedItems = selected;
    this.accepted?.();
  }
}

/** `vscode` exists only inside the editor, so the module is replaced here by the call `package-pick.ts` makes. */
const editor = vi.hoisted(() => {
  const spies = { createQuickPick: vi.fn<() => unknown>() };

  return spies;
});

vi.mock('vscode', () => {
  const window = { createQuickPick: editor.createQuickPick };
  const module = { window };

  return module;
});

const UI: PickItem = { label: '@acme/widgets', description: 'packages/ui', root: '/repo', value: '@acme/widgets' };

const WEB: PickItem = { label: '@acme/site', description: 'apps/web', root: '/repo', value: '@acme/site' };

const marksOf = (rows: PackageRow[]): boolean[] => rows.map((row) => row.alwaysShow);

describe('FEATURE: package pick', () => {
  let pick: FakePick;
  let picked: Promise<PickItem | undefined>;

  beforeEach(() => {
    pick = new FakePick();
    editor.createQuickPick.mockReturnValue(pick);
    picked = pickPackage([UI, WEB], 'Select a package');
  });

  describe('GIVEN the pick is open', () => {
    it('WHEN nothing is typed THEN it lists every package, matching names and paths', () => {
      expect(pick.isShown).toBe(true);
      expect(pick.placeholder).toBe('Select a package');
      expect(pick.matchOnDescription).toBe(true);
      expect(pick.itemsSet.map(marksOf)).toStrictEqual([[false, false]]);
    });

    it('WHEN a path as shown is typed THEN the list is left to the editor', () => {
      pick.type('packages/ui');

      expect(pick.itemsSet).toHaveLength(1);
    });

    it('WHEN another spelling of a path is typed THEN its package always shows, until the text changes', () => {
      pick.type('./packages/ui');
      pick.type('nothing');
      pick.type('nothing here');

      expect(pick.itemsSet.map(marksOf)).toStrictEqual([
        [false, false],
        [true, false],
        [false, false]
      ]);
    });

    it('WHEN a row is accepted THEN it is the result and the pick is disposed', async () => {
      pick.accept([{ ...WEB, alwaysShow: false }]);

      const result = await picked;

      expect(result?.value).toBe('@acme/site');
      expect(pick.dispose).toHaveBeenCalledOnce();
    });

    it('WHEN it is accepted with no row THEN it stays open', () => {
      pick.accept([]);

      expect(pick.isShown).toBe(true);
      expect(pick.dispose).not.toHaveBeenCalled();
    });

    it('WHEN a row is accepted that the new text no longer finds THEN it stays open', () => {
      pick.type('./packages/ui');
      pick.type('nothing');
      pick.accept([{ ...UI, alwaysShow: false }]);

      expect(pick.isShown).toBe(true);
      expect(pick.dispose).not.toHaveBeenCalled();
    });

    it.each([
      ['another spelling of its path', './packages/ui', true],
      ['its name', ' Widgets ', false],
      ['its path as shown', 'Packages/UI', false]
    ])('WHEN a row is accepted by %s after a path in another spelling THEN it is the result', async (_form, typed, alwaysShow) => {
      pick.type('./packages/');
      pick.type(typed);
      pick.accept([{ ...UI, alwaysShow }]);

      const result = await picked;

      expect(result?.value).toBe('@acme/widgets');
    });

    it('WHEN it is closed THEN the result is undefined and the pick is disposed', async () => {
      pick.hide();

      await expect(picked).resolves.toBeUndefined();
      expect(pick.dispose).toHaveBeenCalledOnce();
    });
  });
});
