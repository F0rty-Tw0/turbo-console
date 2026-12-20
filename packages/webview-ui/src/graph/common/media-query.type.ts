/** The part of a media query the page uses: whether it matches now, and the event for when that changes. */
export type WatchedMediaQuery = Pick<MediaQueryList, 'matches' | 'addEventListener'>;
