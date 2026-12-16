import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

import { exportImage } from './graph-toolbar-actions.ts';
import { EXPORT_SVG_MAX } from '../../bridge/common/graph-message.const.ts';
import type { GraphImage } from '../common/graph-image.type.ts';
import type { TaskPanel } from '../common/graph-task.type.ts';
import type { ExportActions } from '../common/toolbar-actions.type.ts';

type ExportRig = {
  readonly actions: ExportActions;
  readonly post: Mock<ExportActions['post']>;
  readonly showNotice: Mock<TaskPanel['notice']>;
};

const BACKGROUND = '#1f1f1f';

const FAILED = 'Could not export the image';

const TOO_LARGE = 'The graph is too large to export.';

const PNG_IMAGE: GraphImage = { format: 'png', png: 'AAAA' };

const SVG_IMAGE: GraphImage = { format: 'svg', svg: '<svg/>' };

const background = (): string => BACKGROUND;

const pngExport = (): GraphImage => PNG_IMAGE;

const svgExport = (): GraphImage => SVG_IMAGE;

const throwingExport = (): GraphImage => {
  throw new Error('canvas too large');
};

/** An export whose SVG has `length` characters. */
const svgExportOf = (length: number): (() => GraphImage) => {
  const image: GraphImage = { format: 'svg', svg: 'a'.repeat(length) };

  return () => image;
};

/** One press's actions over the view's `draw`, with the notice line reading `noticeText`. */
const rigOf = (draw: (bg: string) => GraphImage, noticeText: string): ExportRig => {
  const post = vi.fn<ExportActions['post']>();
  const notice = { textContent: noticeText };
  const showNotice = vi.fn<TaskPanel['notice']>();
  const view = { exportImage: draw };
  const actions: ExportActions = { view, background, post, notice, showNotice };
  const rig: ExportRig = { actions, post, showNotice };

  return rig;
};

describe('FEATURE: exportImage', () => {
  describe('GIVEN a view that exports a PNG', () => {
    it('WHEN pressed THEN exactly one exportImage is posted with it, built from the background', () => {
      const draw = vi.fn<(bg: string) => GraphImage>().mockReturnValue(PNG_IMAGE);
      const rig = rigOf(draw, '');

      exportImage(rig.actions);

      expect(draw).toHaveBeenCalledExactlyOnceWith(BACKGROUND);
      expect(rig.post).toHaveBeenCalledExactlyOnceWith({ type: 'exportImage', png: 'AAAA' });
    });
  });

  describe('GIVEN a view that exports an SVG', () => {
    it('WHEN pressed THEN exactly one exportSvg is posted with it', () => {
      const rig = rigOf(svgExport, '');

      exportImage(rig.actions);

      expect(rig.post).toHaveBeenCalledExactlyOnceWith({ type: 'exportSvg', svg: '<svg/>' });
    });

    it('WHEN it has exactly EXPORT_SVG_MAX characters THEN it is posted', () => {
      const rig = rigOf(svgExportOf(EXPORT_SVG_MAX), '');

      exportImage(rig.actions);

      expect(rig.post).toHaveBeenCalledOnce();
      expect(rig.showNotice).not.toHaveBeenCalled();
    });

    it('WHEN it has one character more THEN nothing is posted and the notice line says it is too large', () => {
      const rig = rigOf(svgExportOf(EXPORT_SVG_MAX + 1), '');

      exportImage(rig.actions);

      expect(rig.post).not.toHaveBeenCalled();
      expect(rig.showNotice).toHaveBeenCalledExactlyOnceWith(TOO_LARGE);
    });
  });

  describe.each([
    { format: 'png', draw: pngExport },
    { format: 'svg', draw: svgExport }
  ])('GIVEN a view that exports a good $format', ({ draw }) => {
    it.each([FAILED, TOO_LARGE])('WHEN pressed while the notice line reads "%s" THEN the line hides', (shown) => {
      const rig = rigOf(draw, shown);

      exportImage(rig.actions);

      expect(rig.showNotice).toHaveBeenCalledExactlyOnceWith(null);
    });

    it('WHEN pressed while the notice line shows another notice THEN that notice stays', () => {
      const rig = rigOf(draw, '2 tasks were not found');

      exportImage(rig.actions);

      expect(rig.showNotice).not.toHaveBeenCalled();
    });
  });

  describe('GIVEN a view whose export throws', () => {
    it('WHEN pressed THEN nothing is posted', () => {
      const rig = rigOf(throwingExport, '');

      exportImage(rig.actions);

      expect(rig.post).not.toHaveBeenCalled();
    });

    it('WHEN pressed THEN the notice line shows "Could not export the image"', () => {
      const rig = rigOf(throwingExport, '');

      exportImage(rig.actions);

      expect(rig.showNotice).toHaveBeenCalledExactlyOnceWith(FAILED);
    });
  });
});
