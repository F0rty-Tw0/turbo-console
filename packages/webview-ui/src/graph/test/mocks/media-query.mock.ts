import { vi } from 'vitest';

import type { WatchedMediaQuery } from '../../common/media-query.type.ts';
import type { SwitchableMediaQueryMock } from '../common/media-query.type.ts';

/** A media query fixed at `matches`, every listener call a spy. */
export const mediaQueryMock = (matches: boolean): WatchedMediaQuery => {
  const query: WatchedMediaQuery = {
    matches,
    addEventListener: vi.fn()
  };

  return query;
};

/** A media query starting at `matches` whose `change` listeners run on each `flip`. */
export const switchableMediaQueryMock = (matches: boolean): SwitchableMediaQueryMock => {
  const state = { matches };
  const target = new EventTarget();
  const addEventListener = target.addEventListener.bind(target);
  const query: WatchedMediaQuery = {
    get matches(): boolean {
      return state.matches;
    },
    addEventListener: vi.fn(addEventListener)
  };
  const flip = (next: boolean): void => {
    state.matches = next;
    target.dispatchEvent(new Event('change'));
  };
  const mock: SwitchableMediaQueryMock = { query, flip };

  return mock;
};
