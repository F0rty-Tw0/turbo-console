import type { Mocked } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import type { GraphView } from '../common/graph-page.type.ts';
import { FOLDER_PADDING_PX } from '../common/graph.const.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import type { ModuleCanvas } from '../common/module-canvas.type.ts';
import type { ModuleLayoutDeps, ModuleRedraw } from '../common/module-mode.type.ts';
import type { ModuleMeasures } from '../common/module-scene.type.ts';
import type { LayoutRuns } from '../test/common/graph-layouts.type.ts';
import { graphViewMock } from '../test/mocks/graph-view.mock.ts';
import { layoutRunsMock } from '../test/mocks/layout-runner.mock.ts';
import { moduleCanvasMock } from '../test/mocks/module-canvas.mock.ts';
import { HOME_CAMERA_STUB } from '../test/stubs/layout.stub.ts';
import { MODULES_CROSSED_POSITIONS_STUB, MODULES_FOUND_STUB, MODULE_MEASURES_STUB } from '../test/stubs/module-scene.stub.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { resultOf } from '../test/utils/graph-layouts.spec.util.ts';
import { freshModulesViewOf } from '../utils/fresh-view-state.util.ts';
import { moduleLoopsOf } from '../utils/module-loops.util.ts';
import { GraphModuleLayout } from './graph-module-layout.ts';

const FRESH_WEB: ModulesViewState = freshModulesViewOf('web');

const WEB_VIEW: ModulesViewState = { ...FRESH_WEB, expanded: ['src'] };

const KEEP: ModuleRedraw = { kind: 'keep' };

const INDEX_ID = 'file:index.ts';

const UI_ID = 'dir:src/ui';

/** What the runner answers: the crossed cards, so every draw asks for the same tidy. */
const CROSSED_RESULT: LayoutResult = resultOf('modules', MODULES_CROSSED_POSITIONS_STUB);

const FAR_UI: Position = { x: 300, y: 100 };

/** The crossed cards with ui, the card under the index → a line, dragged far off it. */
const CLEAR_POSITIONS: Positions = { ...MODULES_CROSSED_POSITIONS_STUB, [UI_ID]: FAR_UI };

const SRC_CARD_IDS = [UI_ID, 'dir:src/lib', 'file:src/a.ts'];

const COLUMN_TOP: Position = { x: 0, y: -200 };

const COLUMN_MIDDLE: Position = { x: 0, y: 0 };

const COLUMN_BOTTOM: Position = { x: 0, y: 400 };

const RIGHT_OF_COLUMN: Position = { x: 160, y: 300 };

const FAR_STUB: Position = { x: 506, y: 800 };

/** index.ts right of the src column with the lib → `@s/x` line through its right half, so it clears by a move toward src. */
const BESIDE_SRC: Positions = {
  [UI_ID]: COLUMN_TOP,
  'dir:src/lib': COLUMN_MIDDLE,
  'file:src/a.ts': COLUMN_BOTTOM,
  [INDEX_ID]: RIGHT_OF_COLUMN,
  'pkg:@s/x': FAR_STUB
};

/** Wider than a card, so the src frame reaches past where index.ts would go. */
const WIDE_TITLE_PX = 124;

const WIDE_TITLES: ModuleMeasures = { ...MODULE_MEASURES_STUB, titleWidthOf: (): number => WIDE_TITLE_PX };

/** From the left side of src's cards to the right side of its frame under the wide title. */
const WIDE_FRAME_REACH_PX = WIDE_TITLE_PX + FOLDER_PADDING_PX;

describe('FEATURE: GraphModuleLayout Tidy lines', () => {
  let view: Mocked<GraphView>;
  let canvas: Mocked<ModuleCanvas>;
  let runs: LayoutRuns;
  let layout: GraphModuleLayout;

  const layoutWith = (measures: ModuleMeasures): GraphModuleLayout => {
    const frames = { arm: vi.fn() };
    const { runner } = runs;
    const deps: ModuleLayoutDeps = {
      view,
      runner,
      measures,
      frames,
      showGraph: vi.fn(),
      onFailure: vi.fn(),
      now: frozenNow,
      loopsOf: moduleLoopsOf
    };

    return new GraphModuleLayout(deps);
  };

  const draw = (): void => void layout.draw(MODULES_FOUND_STUB, WEB_VIEW, KEEP);

  beforeEach(() => {
    const base = graphViewMock(HOME_CAMERA_STUB);

    canvas = moduleCanvasMock();
    canvas.positions.mockReturnValue(MODULES_CROSSED_POSITIONS_STUB);
    view = { ...base, modules: canvas };
    runs = layoutRunsMock();
    layout = layoutWith(MODULE_MEASURES_STUB);
  });

  describe('GIVEN no scene drawn yet', () => {
    it('WHEN the reader tidies THEN no card moves', () => {
      layout.tidy();

      expect(canvas.setPositions).not.toHaveBeenCalled();
    });

    it('WHEN the reader tidies while the first draw runs THEN no card moves', () => {
      draw();
      layout.tidy();

      expect(canvas.setPositions).not.toHaveBeenCalled();
    });
  });

  describe('GIVEN a drawn scene', () => {
    beforeEach(async () => {
      draw();
      await runs.settle(0, CROSSED_RESULT);
    });

    describe('WHEN the reader tidies a line through ui', () => {
      beforeEach(() => {
        layout.tidy();
      });

      it('THEN the cards are placed once', () => {
        expect(canvas.setPositions).toHaveBeenCalledOnce();
      });

      it('THEN ui is placed off the line', () => {
        const placed = canvas.setPositions.mock.lastCall?.[0];

        expect(placed).not.toHaveProperty([UI_ID, 'x'], 0);
      });

      it('THEN ui keeps its y', () => {
        const placed = canvas.setPositions.mock.lastCall?.[0];

        expect(placed).toHaveProperty([UI_ID, 'y'], 100);
      });

      it('THEN the camera stays', () => {
        expect([view.setViewport.mock.calls, view.fit.mock.calls, view.open.mock.calls]).toStrictEqual([[], [], []]);
      });

      it('THEN nothing is laid out again', () => {
        expect(runs.count()).toBe(1);
      });
    });

    it('WHEN the reader dragged ui off the line and tidies THEN no card moves', () => {
      canvas.positions.mockReturnValue(CLEAR_POSITIONS);
      layout.tidy();

      expect(canvas.setPositions).not.toHaveBeenCalled();
    });

    it('WHEN the canvas is cleared and the reader tidies THEN no card moves', () => {
      layout.clear();
      layout.tidy();

      expect(canvas.setPositions).not.toHaveBeenCalled();
    });

    it('WHEN the reader tidies and the scene is drawn again THEN it shows the positions of the new run', async () => {
      layout.tidy();
      draw();
      await runs.settle(1, CROSSED_RESULT);

      expect(canvas.show.mock.lastCall?.[0].positions).toStrictEqual(MODULES_CROSSED_POSITIONS_STUB);
    });

    it('WHEN the next run is dropped and the reader tidies THEN the kept scene is tidied', async () => {
      draw();
      await runs.settle(1, null);
      layout.tidy();

      expect(canvas.setPositions).toHaveBeenCalledOnce();
    });

    it('WHEN an overtaken draw settles before the newest and the reader tidies THEN no card moves', async () => {
      draw();
      draw();
      await runs.settle(1, null);
      layout.tidy();

      expect(canvas.setPositions).not.toHaveBeenCalled();
    });

    it('WHEN the newest draw settles after the overtaken one and the reader tidies THEN the cards are placed', async () => {
      draw();
      draw();
      await runs.settle(1, null);
      await runs.settle(2, CROSSED_RESULT);
      layout.tidy();

      expect(canvas.setPositions).toHaveBeenCalledOnce();
    });
  });

  describe('GIVEN index.ts beside src, crossed by a line it would clear by moving toward src', () => {
    /** How far right of the left side of src's cards index.ts starts after a tidy; every card is as wide. */
    const tidiedReach = async (measures: ModuleMeasures): Promise<number> => {
      canvas.positions.mockReturnValue(BESIDE_SRC);
      layout = layoutWith(measures);
      draw();
      await runs.settle(0, CROSSED_RESULT);
      layout.tidy();

      const placed = canvas.setPositions.mock.lastCall?.[0] ?? BESIDE_SRC;
      const xOf = (id: string): number => placed[id]?.x ?? Number.NaN;
      const srcXs = SRC_CARD_IDS.map(xOf);

      return xOf(INDEX_ID) - Math.min(...srcXs);
    };

    it('WHEN the src title is narrow THEN index.ts moves to where a wide title would reach', async () => {
      const reach = await tidiedReach(MODULE_MEASURES_STUB);

      expect(reach).toBeLessThan(WIDE_FRAME_REACH_PX);
    });

    it('WHEN the src title is wide THEN index.ts stays clear of the src frame', async () => {
      const reach = await tidiedReach(WIDE_TITLES);

      expect(reach).toBeGreaterThanOrEqual(WIDE_FRAME_REACH_PX);
    });
  });
});
