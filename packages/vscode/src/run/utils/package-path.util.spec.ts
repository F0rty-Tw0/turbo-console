import { describe, expect, it } from 'vitest';

import type { PickItem } from '../common/picker.type.ts';
import { packageRows } from './package-path.util.ts';

const POSIX_ROOT = '/repo';

const WINDOWS_ROOT = 'e:\\repo';

const EVERY_PATH = ['.', 'packages/ui', 'packages/ui-kit', 'packages/ui/icons', 'ui'];

const UI_PATHS = ['packages/ui', 'packages/ui-kit', 'packages/ui/icons'];

const UI_FOLDER_PATHS = ['packages/ui', 'packages/ui/icons'];

const itemAt = (root: string, path: string): PickItem => {
  const item: PickItem = { label: `name of ${path}`, description: path, root, value: path };

  return item;
};

const markedPaths = (root: string, typed: string): string[] => {
  const items = EVERY_PATH.map((path) => itemAt(root, path));
  const marked = packageRows(items, typed).filter((row) => row.alwaysShow);

  return marked.map((row) => row.value);
};

describe('FEATURE: package rows by folder path', () => {
  describe.each([POSIX_ROOT, WINDOWS_ROOT])('GIVEN packages in the root %s', (root) => {
    it.each([
      ['backslashes', 'packages\\ui', UI_PATHS],
      ['upper case and backslashes', 'Packages\\UI', UI_PATHS],
      ['a slash at the end', 'packages/ui/', UI_FOLDER_PATHS],
      ['a backslash at the end', 'packages\\ui\\', UI_FOLDER_PATHS],
      ['the end of a path and a slash', 'ui/', ['packages/ui', 'packages/ui/icons', 'ui']],
      ['./ first', './packages/ui', UI_PATHS],
      ['.\\ first', '.\\packages\\ui', UI_PATHS],
      ['./ first and the whole folder', './packages/ui/', UI_FOLDER_PATHS],
      ['./ first and a slash at the end', './ui/', ['ui']],
      ['only ./', './', EVERY_PATH],
      ['quotes', '"packages\\ui"', UI_PATHS],
      ['single quotes', "'packages/ui'", UI_PATHS],
      ['quotes around a path as shown', '"packages/ui"', UI_PATHS],
      ['spaces around it', '  packages\\ui  ', UI_PATHS]
    ])('WHEN the text has %s THEN the packages at that path are marked', (_form, typed, expected) => {
      expect(markedPaths(root, typed)).toStrictEqual(expected);
    });

    it.each([
      ['nothing', ''],
      ['a name', 'ui'],
      ['a path as shown', 'packages/ui'],
      ['a full path outside the root', '/elsewhere/packages/ui'],
      ['a folder that only starts like the root', `${root}-old/ui`]
    ])("WHEN the text is %s THEN no row is marked, so the editor's own filter decides", (_form, typed) => {
      expect(markedPaths(root, typed)).toStrictEqual([]);
    });
  });

  describe.each([
    ['a POSIX root', POSIX_ROOT, '/repo/packages/ui'],
    ['a POSIX root ending in its separator', '/', '/packages/ui'],
    ['a Windows root', WINDOWS_ROOT, 'e:\\repo\\packages\\ui'],
    ['a Windows root and another drive case', WINDOWS_ROOT, 'E:\\repo\\packages\\ui'],
    ['a Windows root and forward slashes', WINDOWS_ROOT, 'E:/repo/packages/ui'],
    ['a Windows drive as the root', 'e:\\', 'E:\\packages\\ui'],
    ['a Windows root and a Git Bash path', WINDOWS_ROOT, '/e/repo/packages/ui'],
    ['a Windows root and a WSL path', WINDOWS_ROOT, '/mnt/e/repo/packages/ui'],
    ['a Windows root and quotes', WINDOWS_ROOT, '"E:\\repo\\packages\\ui"'],
    ['a root with upper case letters', '/Users/Jane/Repo', '/Users/Jane/Repo/packages/ui'],
    ['a WSL root and a Windows path', '/mnt/e/repo', 'E:\\repo\\packages\\ui'],
    ['a POSIX root that looks like a Git Bash drive', '/e/repo', '/e/repo/packages/ui']
  ])('GIVEN %s', (_name, root, typed) => {
    it('WHEN a full path is typed THEN the packages at that path are marked', () => {
      expect(markedPaths(root, typed)).toStrictEqual(UI_PATHS);
    });
  });

  describe('GIVEN a full path', () => {
    it.each([
      ['with a slash at the end', '/repo/packages/ui/', UI_FOLDER_PATHS],
      ['of a folder at the root', '/repo/ui', ['ui']],
      ['of the root itself', '/repo', EVERY_PATH],
      ['of the root itself with a slash', '/repo/', EVERY_PATH]
    ])('WHEN it is typed %s THEN it matches from the start of the path only', (_form, typed, expected) => {
      expect(markedPaths(POSIX_ROOT, typed)).toStrictEqual(expected);
    });
  });

  describe('GIVEN an item', () => {
    it('WHEN its row is built THEN the row keeps the item', () => {
      const item = itemAt(POSIX_ROOT, 'ui');

      expect(packageRows([item], './ui')).toStrictEqual([{ ...item, alwaysShow: true }]);
    });

    it('WHEN its folder has upper case letters THEN another case of them is marked', () => {
      const item = itemAt(POSIX_ROOT, 'Packages/UI');

      expect(packageRows([item], './packages/ui')).toStrictEqual([{ ...item, alwaysShow: true }]);
    });
  });

  describe('GIVEN the same folder in two roots', () => {
    it('WHEN a full path is typed THEN only the package of that root is marked', () => {
      const items = [itemAt('/one', 'ui'), itemAt('/two', 'ui')];
      const marked = packageRows(items, '/two/ui').filter((row) => row.alwaysShow);

      expect(marked.map((row) => row.root)).toStrictEqual(['/two']);
    });
  });
});
