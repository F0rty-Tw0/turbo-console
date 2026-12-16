import type { Mocked } from 'vitest';
import { vi } from 'vitest';

import type { Positions } from '../../../bridge/common/graph-state.type.ts';
import type { ModuleCanvas } from '../../common/module-canvas.type.ts';

/**
 * Every canvas method a spy; nothing is drawn or chosen, so `positions` answers `{}` and `selected`, `kindOf` and
 * `renderedCentre` answer `null`.
 */
export const moduleCanvasMock = (): Mocked<ModuleCanvas> => {
  const none = (): Positions => {
    const positions: Positions = {};

    return positions;
  };
  const canvas: Mocked<ModuleCanvas> = {
    show: vi.fn<ModuleCanvas['show']>(),
    clear: vi.fn<ModuleCanvas['clear']>(),
    paint: vi.fn<ModuleCanvas['paint']>(),
    selected: vi.fn<ModuleCanvas['selected']>(() => null),
    kindOf: vi.fn<ModuleCanvas['kindOf']>(() => null),
    renderedCentre: vi.fn<ModuleCanvas['renderedCentre']>(() => null),
    positions: vi.fn<ModuleCanvas['positions']>(none),
    setPositions: vi.fn<ModuleCanvas['setPositions']>()
  };

  return canvas;
};
