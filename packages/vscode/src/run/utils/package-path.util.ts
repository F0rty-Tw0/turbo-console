import type { PackageRow, PickItem } from '../common/picker.type.ts';
import { posixOf } from './package-lookup.util.ts';

/** Text to look for in a package path; `isFromRoot` when it names a place from the root, so it matches only at the start. */
type PathQuery = {
  readonly text: string;
  readonly isFromRoot: boolean;
};

const QUOTED = /^(?<quote>["'])(?<inner>.*)\k<quote>$/u;

const DRIVE = /^(?<drive>[a-z]):/u;

/** A Windows drive as Git Bash (`/e/`) and WSL (`/mnt/e/`) spell it. */
const MOUNTED_DRIVE = /^\/(?:mnt\/)?(?<drive>[a-z])(?=\/|$)/u;

const HERE = './';

const fromRoot = (text: string): PathQuery => {
  const query: PathQuery = { text, isFromRoot: true };

  return query;
};

/** `root` in posix form and lower case, ending in one separator. */
const rootPrefixOf = (root: string): string => {
  const path = posixOf(root).toLowerCase();
  const isEnded = path.endsWith('/');

  if (isEnded) return path;

  return `${path}/`;
};

/** `path` with its Windows drive spelled as the root spells drives: `e:` for a root on one, else WSL's `/mnt/e`. */
const onDriveOf = (rootPrefix: string, path: string): string => {
  const isOnDrive = DRIVE.test(rootPrefix);

  if (!isOnDrive) return path.replace(DRIVE, '/mnt/$<drive>');

  return path.replace(MOUNTED_DRIVE, '$<drive>:');
};

/**
 * The path `typed` spells in a form the editor's own filter misses: backslashes, a separator at the end, `./` first, a
 * full path under `root` (Git Bash and WSL spellings included), or any text in quotes. `null` for other text, which that filter already matches.
 */
const pathQueryOf = (typed: string, root: string): PathQuery | null => {
  const plain = typed.trim().toLowerCase();
  const path = posixOf(plain.replace(QUOTED, '$<inner>'));

  if (path === '') return null;

  const rootPrefix = rootPrefixOf(root);
  const fullPath = onDriveOf(rootPrefix, path);
  const folder = `${fullPath}/`;
  const isUnderRoot = folder.startsWith(rootPrefix);

  if (isUnderRoot) return fromRoot(fullPath.slice(rootPrefix.length));

  const isRelative = path.startsWith(HERE);

  if (isRelative) return fromRoot(path.slice(HERE.length));

  const isFolder = path.endsWith('/');

  if (path === plain && !isFolder) return null;

  const part: PathQuery = { text: path, isFromRoot: false };

  return part;
};

const isMatch = (item: PickItem, query: PathQuery | null): boolean => {
  if (query === null) return false;

  const path = `${item.description.toLowerCase()}/`;

  if (query.isFromRoot) return path.startsWith(query.text);

  return path.includes(query.text);
};

/** Whether the editor's own filter lists `item` for `typed`: its name or its path as shown contains the text. */
export const isFoundAsShown = (item: PickItem, typed: string): boolean => {
  const text = typed.trim().toLowerCase();
  const shown = [item.label, item.description];

  return shown.some((part) => part.toLowerCase().includes(text));
};

/**
 * The package rows for the text typed so far. A row whose folder path the text spells in another form (Windows, `./`, a
 * separator at the end, a full path) is marked `alwaysShow`, since the editor's filter would drop it.
 */
export const packageRows = (items: PickItem[], typed: string): PackageRow[] => {
  const rowOf = (item: PickItem): PackageRow => {
    const query = pathQueryOf(typed, item.root);
    const row: PackageRow = { ...item, alwaysShow: isMatch(item, query) };

    return row;
  };

  return items.map(rowOf);
};
