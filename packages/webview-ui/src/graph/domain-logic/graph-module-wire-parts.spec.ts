import type { Mock, Mocked } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { controlsActionsOf, relayoutOf } from './graph-module-wire-parts.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import type { ModuleViewEditMode } from '../common/module-controls.type.ts';
import type { ModuleInputMode, ModulePhase } from '../common/module-mode.type.ts';
import type { ModulePanelSelection } from '../common/module-selection.type.ts';
import { MODULES_FOUND_STUB } from '../test/stubs/module-scene.stub.ts';
import { freshModulesViewOf } from '../utils/fresh-view-state.util.ts';

const WEB_VIEW: ModulesViewState = freshModulesViewOf('web');

const WEB_SHOWN: ModulePhase = { kind: 'shown', name: 'web', found: MODULES_FOUND_STUB };

describe('FEATURE: module wire parts', () => {
  let view: Mock<ModuleInputMode['view']>;
  let update: Mock<ModuleInputMode['update']>;

  beforeEach((): void => {
    view = vi.fn<ModuleInputMode['view']>(() => WEB_VIEW);
    update = vi.fn<ModuleInputMode['update']>();
  });

  describe('GIVEN a modules view saved', () => {
    it('WHEN Re-layout or Retry is asked THEN the view is drawn again by a forced relayout redraw', () => {
      relayoutOf({ view, update });

      expect(update.mock.calls).toStrictEqual([[WEB_VIEW, { kind: 'relayout' }]]);
    });
  });

  describe('GIVEN no modules view saved', () => {
    it('WHEN Re-layout or Retry is asked THEN nothing is drawn', () => {
      view.mockReturnValue(null);

      relayoutOf({ view, update });

      expect(update).not.toHaveBeenCalled();
    });
  });

  describe('GIVEN web shown with its folders closed', () => {
    it('WHEN the Controls report Expand all THEN web is drawn once with every folder open, by an expand redraw', () => {
      const mode: Mocked<ModuleViewEditMode> = {
        view: vi.fn(() => WEB_VIEW),
        phase: vi.fn(() => WEB_SHOWN),
        update: vi.fn(),
        save: vi.fn()
      };
      const selection: Mocked<ModulePanelSelection> = {
        clear: vi.fn(),
        scanAgain: vi.fn(),
        focus: vi.fn(),
        fold: vi.fn(),
        clearFocus: vi.fn(),
        setDepth: vi.fn()
      };

      controlsActionsOf(mode, selection).onExpandAll();

      const opened: ModulesViewState = { ...WEB_VIEW, expanded: ['src', 'src/lib', 'src/ui'] };

      expect(mode.update.mock.calls).toStrictEqual([[opened, { kind: 'expand' }]]);
    });
  });
});
