import type { TreeMode } from './tree-row.type.ts';

/** One row of the View Options picker: the label and id of the command it runs, its codicon id, and whether what it names is on now. */
export type ViewOption = {
  readonly label: string;
  readonly command: string;
  readonly icon: string;
  readonly isOn: boolean;
};

/** The two rows of a toggle: `show` while it is off, `hide` while it is on. */
export type ToggleOptions = {
  readonly show: ViewOption;
  readonly hide: ViewOption;
};

/** What the Packages view shows now, read once as the picker opens. */
export type ViewState = {
  readonly mode: TreeMode;
  readonly hasScripts: boolean;
  readonly scriptsShown: boolean;
  readonly scopeShown: boolean;
  readonly predictionShown: boolean;
  readonly affectedShown: boolean;
};

/** The picker's rows: what the tree lists, then the overlays drawn over it. */
export type ViewOptionGroups = {
  readonly view: ViewOption[];
  readonly overlays: ViewOption[];
};
