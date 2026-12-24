import type { Mocked } from 'vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import type { ModuleScreen, ModuleScreenLayout } from '../common/module-mode.type.ts';
import type { ModuleScene, ModuleShown } from '../common/module-scene.type.ts';
import type { PageElements } from '../common/page-elements.type.ts';
import { fakeDocumentMock } from '../test/mocks/fake-document.mock.ts';
import { pageMock } from '../test/mocks/page.mock.ts';
import { ALL_SHOWN_STUB } from '../test/stubs/module-scene.stub.ts';
import { settled } from '../test/utils/graph-package-side.spec.util.ts';
import { modulesFoundOf } from '../test/utils/modules-found.spec.util.ts';
import { freshModulesViewOf } from '../utils/fresh-view-state.util.ts';
import { moduleLoopsOf } from '../utils/module-loops.util.ts';
import { moduleScreenOf } from './graph-module-screen.ts';

/** The circular line as the page shows it: its text, whether it is hidden and whether its colour key is drawn. */
type CircularLine = [text: string | null, isHidden: HTMLElement['hidden'], hasKey: boolean];

const EMPTY_SCENE: ModuleScene = { boxes: [], leaves: [], links: [], leafCount: 0, fileIds: [], circular: new Set() };

/** Two files whose only loop needs the type-only import back. */
const LOOP_FOUND = modulesFoundOf([
  ['a', 'b', 's'],
  ['b', 'a', 't']
]);

const MORE_FILES = Array.from({ length: 299 }, (_, index) => `f${index}`);

/** `LOOP_FOUND` with 301 files, so Expand all shows its opening notice. */
const BIG_LOOP_FOUND: ModulesFound = { ...LOOP_FOUND, files: LOOP_FOUND.files.concat(MORE_FILES) };

const NO_FILES_FOUND: ModulesFound = modulesFoundOf([]);

const FRESH_WEB: ModulesViewState = freshModulesViewOf('web');

const TYPES_OFF: ModuleShown = { ...ALL_SHOWN_STUB, types: false };

const VIEW: ModulesViewState = { ...FRESH_WEB, shown: ALL_SHOWN_STUB };

const VIEW_TYPES_OFF: ModulesViewState = { ...FRESH_WEB, shown: TYPES_OFF };

const ONE_LOOP: CircularLine = ['1 circular import in 2 files', false, true];

const NO_LOOP: CircularLine = ['No circular imports', false, false];

describe('FEATURE: the circular imports line of the modules bar', () => {
  let page: PageElements;
  let layout: Mocked<ModuleScreenLayout>;
  let screen: ModuleScreen;
  let paintFrame: () => void;

  const lineOf = (): CircularLine => {
    const { circular } = page.modules;

    return [circular.textContent, circular.hidden, circular.classList.contains('has-circular')];
  };

  beforeEach(() => {
    vi.stubGlobal('document', fakeDocumentMock());
    page = pageMock();
    layout = { draw: vi.fn(async (): Promise<void> => Promise.resolve()), scene: vi.fn(() => EMPTY_SCENE), clear: vi.fn() };

    const holdFrame = (resolve: () => void): void => {
      paintFrame = resolve;
    };
    const nextPaint = async (): Promise<void> => new Promise(holdFrame);

    screen = moduleScreenOf({ page, layout, showGraph: vi.fn(), onDrawn: vi.fn(), nextPaint, loopsOf: moduleLoopsOf });
    screen.enter();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN a package whose only loop needs a type-only import', () => {
    it('WHEN it is shown with type-only imports on THEN the line counts the loop', () => {
      screen.shown('web', LOOP_FOUND, VIEW, { kind: 'first' });

      expect(lineOf()).toStrictEqual(ONE_LOOP);
    });

    it('WHEN it is shown with type-only imports off THEN the line reads No circular imports', () => {
      screen.shown('web', LOOP_FOUND, VIEW_TYPES_OFF, { kind: 'first' });

      expect(lineOf()).toStrictEqual(NO_LOOP);
    });
  });

  describe('GIVEN the package shown', () => {
    beforeEach(() => {
      screen.shown('web', LOOP_FOUND, VIEW, { kind: 'first' });
    });

    it('WHEN it is drawn again with type-only imports off THEN the line follows', () => {
      screen.drawAgain(LOOP_FOUND, VIEW_TYPES_OFF, { kind: 'keep' });

      expect(lineOf()).toStrictEqual(NO_LOOP);
    });

    it('WHEN it is scanned again THEN the line is hidden', () => {
      screen.scanning('web');

      expect(page.modules.circular.hidden).toBe(true);
    });

    it('WHEN a scan fails with the graph still drawn THEN the line stays', () => {
      screen.failed('web');

      expect(lineOf()).toStrictEqual(ONE_LOOP);
    });

    it('WHEN a scan fails and type-only imports are turned off THEN the line follows', () => {
      screen.failed('web');
      screen.drawAgain(LOOP_FOUND, VIEW_TYPES_OFF, { kind: 'keep' });

      expect(lineOf()).toStrictEqual(NO_LOOP);
    });
  });

  describe('GIVEN Expand all pressed on the package with 301 files', () => {
    beforeEach(() => {
      screen.shown('web', BIG_LOOP_FOUND, VIEW, { kind: 'expand' });
    });

    it('WHEN the draw has not ended THEN the line is hidden', () => {
      expect(page.modules.circular.hidden).toBe(true);
    });

    it('WHEN the draw ends THEN the line is back', async () => {
      paintFrame();
      await settled();

      expect(lineOf()).toStrictEqual(ONE_LOOP);
    });

    it('WHEN type-only imports are turned off before the draw ends THEN the line is back for the new view', async () => {
      screen.drawAgain(BIG_LOOP_FOUND, VIEW_TYPES_OFF, { kind: 'keep' });
      paintFrame();
      await settled();

      expect(lineOf()).toStrictEqual(NO_LOOP);
    });
  });

  describe('GIVEN a first scan that failed with no graph drawn', () => {
    beforeEach(() => {
      layout.scene.mockReturnValue(null);
      screen.scanning('web');
      screen.failed('web');
    });

    it('WHEN it is drawn again THEN the line stays hidden and the counts line stays empty', () => {
      screen.drawAgain(LOOP_FOUND, VIEW_TYPES_OFF, { kind: 'keep' });

      expect([page.modules.circular.hidden, page.modules.status.textContent]).toStrictEqual([true, '']);
    });
  });

  describe('GIVEN a package shown, then a scan that failed with no graph left', () => {
    it('WHEN it has failed THEN the line is hidden', () => {
      screen.shown('web', LOOP_FOUND, VIEW, { kind: 'first' });
      layout.scene.mockReturnValue(null);
      screen.failed('web');

      expect(page.modules.circular.hidden).toBe(true);
    });
  });

  describe('GIVEN a package with no source files', () => {
    it('WHEN it is shown THEN the line is hidden', () => {
      screen.shown('web', NO_FILES_FOUND, VIEW, { kind: 'first' });

      expect(page.modules.circular.hidden).toBe(true);
    });
  });
});
