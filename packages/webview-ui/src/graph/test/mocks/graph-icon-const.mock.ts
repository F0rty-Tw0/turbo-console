import type { ActionIconKey, GraphIconId } from '../../common/graph-icon.type.ts';

/** `graph-icon.const.ts` for `vi.doMock`, with `icons` as its action icon table. */
export const graphIconConstMock = (icons: Readonly<Record<ActionIconKey, GraphIconId>>): object => {
   
  const module = { ACTION_ICONS: icons };

  return module;
};
