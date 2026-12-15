import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GraphFrames } from './graph-frames.ts';
import { GraphPackageSide } from './graph-package-side.ts';
import { ViewStateModes } from './view-state-modes.ts';
import type { PackageSideDepsMock } from '../test/common/graph-package-side.type.ts';
import { packageSideDepsMock } from '../test/mocks/graph-package-side.mock.ts';
import { SAVED_FLAT_STUB } from '../test/stubs/graph-layouts.stub.ts';
import { stubPackageSideGlobals } from '../test/utils/graph-package-side.spec.util.ts';

type TidySideParts = {
  readonly side: GraphPackageSide;
};

type TidySideRig = PackageSideDepsMock & TidySideParts;

/** A `GraphPackageSide` over the mocked deps and the real page, its view modes starting flat. */
const rigOf = (): TidySideRig => {
  const mock = packageSideDepsMock();
  const tasks = { onShowTasks: vi.fn(), hasTasks: (): boolean => false, onShowModules: vi.fn() };
  const modes = new ViewStateModes(mock.saver, SAVED_FLAT_STUB);
  const frames = new GraphFrames(mock.deps.now);
  const hooks = { frames, modes, tasks, onMessage: mock.onMessage, onPlaced: mock.onPlaced, onLocation: mock.onLocation };
  const side = new GraphPackageSide(mock.deps, mock.view, hooks);
  const rig: TidySideRig = { ...mock, side };

  return rig;
};

describe('FEATURE: GraphPackageSide Tidy lines', () => {
  beforeEach(() => {
    stubPackageSideGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN the package side on the real page', () => {
    it('WHEN the reader clicks Tidy lines THEN the layouts tidy once', () => {
      const rig = rigOf();
      const tidy = vi.spyOn(rig.side.layouts, 'tidy');

      rig.page.tidy.click();

      expect(tidy).toHaveBeenCalledOnce();
    });
  });
});
