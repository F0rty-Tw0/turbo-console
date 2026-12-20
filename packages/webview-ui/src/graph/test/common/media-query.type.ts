import type { WatchedMediaQuery } from '../../common/media-query.type.ts';

/** A media query a spec flips: `flip` sets `matches` and runs the query's `change` listeners. */
export type SwitchableMediaQueryMock = {
  readonly query: WatchedMediaQuery;
  readonly flip: (matches: boolean) => void;
};
