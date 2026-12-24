import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import { MODULES_MODE_CLASS, MODULE_SHOWN_CAP } from '../common/graph-module.const.ts';
import type { ModuleRedraw, ModuleScreen, ModuleScreenDeps } from '../common/module-mode.type.ts';
import type { ModuleShown } from '../common/module-scene.type.ts';
import type { ModulesBarElements } from '../common/modules-bar.type.ts';
import { moduleBannerOf, moduleFailedTextOf, moduleStatusOf, moduleTooltipOf, modulesTitleOf } from '../utils/module-banner.util.ts';
import { loopsTextOf } from '../utils/module-loops-text.util.ts';
import { moduleLoopsOf } from '../utils/module-loops.util.ts';
import { openingTextOf, scanningTextOf } from '../utils/module-text.util.ts';

/** The banner shows `text`, Retry only with the failed one; `null` hides both. */
const showBanner = (bar: ModulesBarElements, text: string | null, canRetry: boolean): void => {
  bar.bannerText.textContent = text ?? '';
  bar.banner.hidden = text === null;
  bar.retry.hidden = !canRetry;
};

/** The circular imports line for the kinds `shown` lets through, over the whole package; hidden when it has no files. */
const showCircular = (bar: ModulesBarElements, found: ModulesFound, shown: ModuleShown): void => {
  const loops = moduleLoopsOf(found, shown);

  bar.circular.textContent = loopsTextOf(loops);
  bar.circular.classList.toggle('has-circular', loops.count > 0);
  bar.circular.hidden = found.files.length === 0;
};

/**
 * The counts and their tooltip, read from the payload, so toggles never change them, and the circular imports line, which
 * follows the toggles; the banner stays as it is.
 */
const showCounts = (bar: ModulesBarElements, found: ModulesFound, shown: ModuleShown): void => {
  bar.status.textContent = moduleStatusOf(found);
  bar.status.title = moduleTooltipOf(found);
  showCircular(bar, found, shown);
};

/** Puts `text` in place of the counts, with no tooltip and no circular imports line. */
const hideCounts = (bar: ModulesBarElements, text: string): void => {
  bar.status.textContent = text;
  bar.status.title = '';
  bar.circular.hidden = true;
};

/** Title, counts, tooltip, circular imports line and banner of a found scan. */
const showFound = (bar: ModulesBarElements, name: string, found: ModulesFound, shown: ModuleShown): void => {
  const banner = moduleBannerOf(found);

  bar.title.textContent = modulesTitleOf(name);
  showCounts(bar, found, shown);
  showBanner(bar, banner, false);
};

/** Draws the view, then shows the slow notice when more than `MODULE_SHOWN_CAP` leaves are on screen and reports the scene drawn. */
const drawAndWarn = async (
  deps: ModuleScreenDeps,
  found: ModulesFound,
  view: ModulesViewState,
  redraw: ModuleRedraw
): Promise<void> => {
  const { layout, page } = deps;

  await layout.draw(found, view, redraw);

  const drawn = layout.scene();
  const leafCount = drawn?.leafCount ?? 0;

  page.modules.slow.hidden = leafCount <= MODULE_SHOWN_CAP;

  if (drawn !== null) deps.onDrawn(drawn);
};

/**
 * Lets go of the Expand all draw that shows the opening notice, if any: it no longer writes the status line, and does not
 * start if it still waits for its frame.
 */
type ModuleLetGo = { readonly letGo: () => void };

type ModuleDraws = ModuleLetGo & Pick<ModuleScreen, 'drawAgain' | 'shown'>;

/**
 * The screen's draws. An Expand all draw on more than `MODULE_SHOWN_CAP` files holds the status line, which reads
 * "Opening <count> files…": it starts once that is painted, so the text is on screen while the page is blocked, and gives
 * the counts back when it ends. Any other draw takes the line from it at once; a second Expand all is ignored. `drawAgain`
 * writes the counts only when they are on screen or held, so after a failed scan with no graph the line stays empty.
 */
const moduleDrawsOf = (deps: ModuleScreenDeps): ModuleDraws => {
  const bar = deps.page.modules;
  let opening: symbol | null = null;
  const letGo = (): void => {
    opening = null;
  };
  const drawNow = (found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw): void => {
    letGo();
    void drawAndWarn(deps, found, view, redraw);
  };
  const drawAgain = (found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw): void => {
    const isCounted = !bar.circular.hidden;

    if (opening !== null || isCounted) showCounts(bar, found, view.shown);

    drawNow(found, view, redraw);
  };
  const openAll = async (found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw): Promise<void> => {
    const own = Symbol('expand all');

    opening = own;
    hideCounts(bar, openingTextOf(found.files.length));
    await deps.nextPaint();

    if (opening !== own) return;

    await drawAndWarn(deps, found, view, redraw);

    if (opening !== own) return;

    letGo();
    showCounts(bar, found, view.shown);
  };
  const shown = (name: string, found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw): void => {
    const isExpand = redraw.kind === 'expand';
    const isBig = found.files.length > MODULE_SHOWN_CAP;

    if (isExpand && opening !== null) return;

    showFound(bar, name, found, view.shown);

    if (isExpand && isBig) void openAll(found, view, redraw);
    else drawNow(found, view, redraw);
  };
  const draws: ModuleDraws = { letGo, drawAgain, shown };

  return draws;
};

/**
 * The modules screen (spec §7.4): the `modules-mode` class on the page, which shows the modules bar, and the mode buttons,
 * neither pressed while it shows. Waiting and Loading empty the canvas and read "Scanning <P>…"; Shown writes the bar and
 * draws; `drawAgain` draws and leaves the banner; Failed shows "Could not scan <P>." with Retry and, only when no graph is
 * drawn, empties the canvas, drops a draw in flight and empties the status; `reshow` takes the page back from a host
 * message; leaving clears it and presses Packages again, which task mode's enter undoes on a leave to tasks.
 * A scan, a failure with no graph drawn and a leave let go of an Expand all draw that still holds the status line.
 */
export const moduleScreenOf = (deps: ModuleScreenDeps): ModuleScreen => {
  const { page, layout } = deps;
  const bar = page.modules;
  const { letGo, drawAgain, shown } = moduleDrawsOf(deps);
  const enter = (): void => {
    page.root.classList.add(MODULES_MODE_CLASS);
    page.packagesMode.setAttribute('aria-pressed', 'false');
    page.taskMode.setAttribute('aria-pressed', 'false');
  };
  const scanning = (name: string): void => {
    letGo();
    bar.title.textContent = modulesTitleOf(name);
    hideCounts(bar, scanningTextOf(name));
    bar.refresh.hidden = false;
    bar.slow.hidden = true;
    showBanner(bar, null, false);
    layout.clear();
  };
  const isDrawn = (): boolean => layout.scene() !== null;
  const failed = (name: string): void => {
    const failedText = moduleFailedTextOf(name);
    const drawn = layout.scene();

    showBanner(bar, failedText, true);

    if (drawn !== null) return;

    letGo();
    layout.clear();
    hideCounts(bar, '');
  };
  const reshow = (): void => deps.showGraph(null);
  const exit = (): void => {
    letGo();
    layout.clear();
    page.root.classList.remove(MODULES_MODE_CLASS);
    page.packagesMode.setAttribute('aria-pressed', 'true');
  };
  const screen: ModuleScreen = { enter, scanning, shown, drawAgain, isDrawn, failed, reshow, exit };

  return screen;
};
