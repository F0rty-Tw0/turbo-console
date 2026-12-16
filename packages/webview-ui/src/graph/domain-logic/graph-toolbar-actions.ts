import { EXPORT_SVG_MAX } from '../../bridge/common/graph-message.const.ts';
import type { GraphWebviewMessage } from '../../bridge/common/graph-message.type.ts';
import type { GraphImage } from '../common/graph-image.type.ts';
import type { ExportActions, ToolbarWiring } from '../common/toolbar-actions.type.ts';

const EXPORT_FAILED_TEXT = 'Could not export the image';

const EXPORT_TOO_LARGE_TEXT = 'The graph is too large to export.';

const EXPORT_NOTICES = [EXPORT_FAILED_TEXT, EXPORT_TOO_LARGE_TEXT];

const messageOf = (image: GraphImage): GraphWebviewMessage => {
  if (image.format === 'png') {
    const pngMessage: GraphWebviewMessage = { type: 'exportImage', png: image.png };

    return pngMessage;
  }

  const svgMessage: GraphWebviewMessage = { type: 'exportSvg', svg: image.svg };

  return svgMessage;
};

/** Posts the view's image on the theme background; the notice text when it posted nothing, else `null`. */
const postImage = ({ view, background, post }: ExportActions): string | null => {
  try {
    const bg = background();
    const image = view.exportImage(bg);
    const isTooLarge = image.format === 'svg' && image.svg.length > EXPORT_SVG_MAX;

    if (isTooLarge) return EXPORT_TOO_LARGE_TEXT;

    const message = messageOf(image);

    post(message);

    return null;
  } catch {
    return EXPORT_FAILED_TEXT;
  }
};

/**
 * One Export image press: the view's PNG or SVG goes to the host and hides an earlier export notice, leaving any other
 * notice; a throw or an SVG over `EXPORT_SVG_MAX` posts nothing and says so on the notice line.
 */
export const exportImage = (actions: ExportActions): void => {
  const { notice, showNotice } = actions;
  const problem = postImage(actions);

  if (problem !== null) {
    showNotice(problem);

    return;
  }

  const isExportNotice = EXPORT_NOTICES.includes(notice.textContent);

  if (isExportNotice) showNotice(null);
};

/** The click handlers of Fit, Re-layout, Tidy lines, Export image, Retry and Reload; an export failure goes to the notice line. */
export const wireToolbar = (wiring: ToolbarWiring): void => {
  const { page, view, bridge, background, relayout, tidy, showNotice } = wiring;
  const { notice } = page.taskScreen;
  const actions: ExportActions = { view, background, post: bridge.post, notice, showNotice };

  page.fit.addEventListener('click', (): void => view.fit());
  page.relayout.addEventListener('click', relayout);
  page.tidy.addEventListener('click', tidy);
  page.exportImage.addEventListener('click', (): void => exportImage(actions));
  page.retry.addEventListener('click', relayout);
  page.reload.addEventListener('click', (): void => bridge.post({ type: 'reload' }));
};
