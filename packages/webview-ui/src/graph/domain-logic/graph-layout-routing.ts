import type { PageModuleMode } from '../common/module-mode.type.ts';
import type { PageTaskMode } from '../common/page-task-mode.type.ts';
import type { LayoutRouting } from '../common/toolbar-actions.type.ts';

type PackageLayouts = {
  readonly relayout: () => Promise<void>;
  readonly tidy: () => void;
};

/** The package side: its layouts, and the guard every step on them runs through. */
type PackageLayoutSide = {
  readonly layouts: PackageLayouts;
  readonly guard: (step: () => unknown) => Promise<void>;
};

type TaskLayout = { readonly layout: Pick<PageTaskMode['layout'], 'relayout'> };

/** What Re-layout and Tidy lines reach of each mode. */
type LayoutSides = {
  readonly packages: PackageLayoutSide;
  readonly tasks: Pick<PageTaskMode, 'isActive'> & TaskLayout;
  readonly modules: Pick<PageModuleMode, 'isActive' | 'relayout' | 'tidy'>;
};

/**
 * Re-layout, which Retry presses too, and Tidy lines act on the graph of the mode on screen; the package side never lays
 * out or tidies under another mode's canvas. Task mode has no Tidy lines.
 */
export const layoutRoutingOf = (sides: LayoutSides): LayoutRouting => {
  const { packages, tasks, modules } = sides;
  const relayout = (): void => {
    const isModuleMode = modules.isActive();
    const isTaskMode = tasks.isActive();

    if (isModuleMode) modules.relayout();
    else if (isTaskMode) void tasks.layout.relayout();
    else void packages.guard(async (): Promise<void> => packages.layouts.relayout());
  };
  const tidy = (): void => {
    const isModuleMode = modules.isActive();
    const isTaskMode = tasks.isActive();

    if (isModuleMode) modules.tidy();
    else if (!isTaskMode) void packages.guard((): void => packages.layouts.tidy());
  };
  const routing: LayoutRouting = { relayout, tidy };

  return routing;
};
