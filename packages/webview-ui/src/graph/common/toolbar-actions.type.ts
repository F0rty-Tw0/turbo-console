import type { GraphView } from './graph-page.type.ts';
import type { TaskPanel } from './graph-task.type.ts';
import type { PageElements } from './page-elements.type.ts';
import type { Bridge } from '../../bridge/common/bridge.type.ts';

/**
 * What one Export image press goes through: the view's image on `background()`, posted to the host; a failure shows on the
 * visible notice line, a status live region, so screen readers read it once.
 */
export type ExportActions = {
  readonly view: Pick<GraphView, 'exportImage'>;
  readonly background: () => string;
  readonly post: Bridge['post'];
  /** The notice line, read to tell whether it still shows a failure. */
  readonly notice: Pick<HTMLElement, 'textContent'>;
  readonly showNotice: TaskPanel['notice'];
};

/** What `wireToolbar` hangs the toolbar, Retry and Reload clicks on; `relayout` and `tidy` act by mode (`layoutRoutingOf`). */
export type ToolbarWiring = {
  readonly page: Pick<PageElements, 'fit' | 'relayout' | 'tidy' | 'exportImage' | 'retry' | 'reload' | 'taskScreen'>;
  readonly view: Pick<GraphView, 'fit' | 'exportImage'>;
  readonly bridge: Pick<Bridge, 'post'>;
  readonly background: () => string;
  readonly relayout: () => void;
  readonly tidy: () => void;
  /** Task mode's notice line, which also shows in package mode for `PACKAGE_NOTICE_MS`. */
  readonly showNotice: TaskPanel['notice'];
};

/** Re-layout and Tidy lines, each on the graph of the mode on screen. */
export type LayoutRouting = Pick<ToolbarWiring, 'relayout' | 'tidy'>;
